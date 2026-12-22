import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { config as loadEnv } from "dotenv";
import * as archiverPkg from "archiver";
import { GoogleGenAI } from "@google/genai";

type ArchiverFactory = (
  format: "zip" | "tar",
  options?: archiverPkg.ArchiverOptions
) => archiverPkg.Archiver;

const createArchive: ArchiverFactory = (
  (archiverPkg as unknown as { default?: ArchiverFactory }).default ??
  (archiverPkg as unknown as ArchiverFactory)
);

loadEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEEP_RESEARCH_AGENT = "deep-research-preview-04-2026";
const FOLLOWUP_MODEL = "gemini-4-neon";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Add a billing-enabled Gemini API key in Settings > Secrets to run Deep Research."
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 401;
    err.code = "API_KEY_MISSING";
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

interface ParsedActivityStep {
  id: string;
  kind: "thought" | "search" | "url" | "code";
  label: string;
  detail: string;
}

interface ParsedImageArtifact {
  data: string;
  mimeType: string;
}

interface ParsedInteractionPayload {
  id: string;
  status: string;
  error: string | null;
  fullText: string;
  images: ParsedImageArtifact[];
  activitySteps: ParsedActivityStep[];
}

function parseInteraction(interaction: unknown): ParsedInteractionPayload {
  const raw = interaction as {
    id?: string;
    status?: string;
    error?: unknown;
    output_text?: string;
    steps?: Array<Record<string, unknown>>;
  };

  let fullText = "";
  const images: ParsedImageArtifact[] = [];
  const activitySteps: ParsedActivityStep[] = [];
  const steps = Array.isArray(raw.steps) ? raw.steps : [];

  steps.forEach((step, idx) => {
    const stepType = typeof step.type === "string" ? step.type : "";

    if (stepType === "model_output") {
      const content = Array.isArray(step.content)
        ? (step.content as Array<Record<string, unknown>>)
        : [];
      for (const item of content) {
        if (item.type === "text" && typeof item.text === "string") {
          fullText += item.text;
        } else if (
          item.type === "image" &&
          typeof item.data === "string" &&
          item.data.length > 0
        ) {
          images.push({
            data: item.data,
            mimeType:
              typeof item.mime_type === "string" ? item.mime_type : "image/png",
          });
        }
      }
    } else if (stepType === "thought") {
      const summaryArr = Array.isArray(step.summary)
        ? (step.summary as Array<Record<string, unknown>>)
        : [];
      const thoughtText = summaryArr
        .filter((c) => c.type === "text" && typeof c.text === "string")
        .map((c) => String(c.text))
        .join("")
        .trim();
      if (thoughtText) {
        activitySteps.push({
          id: `thought-${idx}`,
          kind: "thought",
          label: "Reasoning",
          detail: thoughtText,
        });
      }
    } else if (stepType === "google_search_call") {
      const args = (step.arguments ?? {}) as Record<string, unknown>;
      const queries = Array.isArray(args.queries)
        ? args.queries.map(String)
        : typeof args.query === "string"
          ? [args.query]
          : [];
      if (queries.length > 0) {
        activitySteps.push({
          id: `search-${idx}`,
          kind: "search",
          label: "Literature Search",
          detail: queries.join(" · "),
        });
      }
    } else if (stepType === "url_context_call") {
      const args = (step.arguments ?? {}) as Record<string, unknown>;
      const urls = Array.isArray(args.urls)
        ? args.urls.map(String)
        : typeof args.url === "string"
          ? [args.url]
          : [];
      if (urls.length > 0) {
        activitySteps.push({
          id: `url-${idx}`,
          kind: "url",
          label: "Source Inspection",
          detail: urls.join(", "),
        });
      }
    } else if (stepType === "code_execution_call") {
      activitySteps.push({
        id: `code-${idx}`,
        kind: "code",
        label: "Analytical Computation",
        detail: "Executing quantitative analysis and chart generation.",
      });
    }
  });

  if (!fullText && typeof raw.output_text === "string") {
    fullText = raw.output_text;
  }

  let errorStr: string | null = null;
  if (raw.error) {
    if (typeof raw.error === "string") {
      errorStr = raw.error;
    } else if (typeof raw.error === "object" && raw.error !== null) {
      const errObj = raw.error as Record<string, unknown>;
      errorStr =
        typeof errObj.message === "string"
          ? errObj.message
          : JSON.stringify(raw.error);
    }
  }

  return {
    id: raw.id ?? "",
    status: raw.status ?? "unknown",
    error: errorStr,
    fullText,
    images,
    activitySteps,
  };
}

function formatApiError(err: unknown): {
  status: number;
  error: string;
  code: string;
  hint: string;
} {
  const e = err as {
    status?: number;
    statusCode?: number;
    code?: string;
    message?: string;
  };
  const msg = e?.message || "Unexpected Gemini API error.";
  const status = e?.status || e?.statusCode || 500;

  if (
    e?.code === "API_KEY_MISSING" ||
    msg.includes("API_KEY_INVALID") ||
    msg.includes("PERMISSION_DENIED") ||
    status === 401 ||
    status === 403
  ) {
    return {
      status: status === 500 ? 403 : status,
      error: msg,
      code: "BILLING_OR_KEY_REQUIRED",
      hint: "Deep Research (deep-research-preview-04-2026) and Gemini 4 Neon require a billing-enabled API key. Configure one in Settings > Secrets, then retry.",
    };
  }

  if (msg.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      error: msg,
      code: "QUOTA_EXCEEDED",
      hint: "Your current API tier has reached its quota or requires a paid billing-enabled key in Settings > Secrets to invoke Deep Research.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    error: msg,
    code: "GEMINI_API_ERROR",
    hint: "Verify network connectivity and API key permissions in Settings > Secrets, then retry.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Step 1: Collaborative Planning — Draft initial Deep Research plan
  app.post("/api/research/plan", async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      if (!prompt || prompt.length < 15) {
        res.status(400).json({
          error: "Please provide a substantive scientific research brief (at least 15 characters).",
          code: "INVALID_INPUT",
        });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        agent: DEEP_RESEARCH_AGENT,
        input: prompt,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
          collaborative_planning: true,
        },
        background: true,
      });

      res.json({
        interactionId: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    }
  });

  // Step 2: Collaborative Planning — Refine existing plan (creates new child interaction)
  app.post("/api/research/refine", async (req, res) => {
    try {
      const previousInteractionId =
        typeof req.body?.previousInteractionId === "string"
          ? req.body.previousInteractionId.trim()
          : "";
      const feedback =
        typeof req.body?.feedback === "string" ? req.body.feedback.trim() : "";

      if (!previousInteractionId || !feedback) {
        res.status(400).json({
          error: "Both previousInteractionId and refinement feedback are required.",
          code: "INVALID_INPUT",
        });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        agent: DEEP_RESEARCH_AGENT,
        input: feedback,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
          collaborative_planning: true,
        },
        previous_interaction_id: previousInteractionId,
        background: true,
      });

      res.json({
        interactionId: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    }
  });

  // Step 3: Collaborative Planning — Approve & Execute full autonomous Deep Research
  app.post("/api/research/execute", async (req, res) => {
    try {
      const previousInteractionId =
        typeof req.body?.previousInteractionId === "string"
          ? req.body.previousInteractionId.trim()
          : "";
      const approvalNote =
        typeof req.body?.note === "string" && req.body.note.trim().length > 0
          ? req.body.note.trim()
          : "The plan looks rigorous and well-structured. Please execute the full autonomous literature review (2016–2026), cite primary STEM journals and preprints, and include a clear architectural specification for the hybrid quantum-classical / AI-ML folding simulation module.";

      if (!previousInteractionId) {
        res.status(400).json({
          error: "previousInteractionId is required to approve and execute a plan.",
          code: "INVALID_INPUT",
        });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        agent: DEEP_RESEARCH_AGENT,
        input: approvalNote,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
          collaborative_planning: false,
          visualization: "auto",
        },
        previous_interaction_id: previousInteractionId,
        background: true,
      });

      res.json({
        interactionId: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    }
  });

  // Poll any active or completed Deep Research interaction
  app.get("/api/research/:id", async (req, res) => {
    try {
      const id = req.params.id?.trim();
      if (!id) {
        res.status(400).json({ error: "Interaction ID is required.", code: "INVALID_INPUT" });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.get(id);
      const parsed = parseInteraction(interaction);
      res.json(parsed);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    }
  });

  // Chained Follow-Up Q&A via gemini-4-neon on completed Deep Research thread
  app.post("/api/research/followup", async (req, res) => {
    try {
      const previousInteractionId =
        typeof req.body?.previousInteractionId === "string"
          ? req.body.previousInteractionId.trim()
          : "";
      const question =
        typeof req.body?.question === "string" ? req.body.question.trim() : "";

      if (!previousInteractionId || !question) {
        res.status(400).json({
          error: "Both previousInteractionId and question are required.",
          code: "INVALID_INPUT",
        });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: FOLLOWUP_MODEL,
        input: question,
        previous_interaction_id: previousInteractionId,
        system_instruction:
          "You are a senior computational biophysicist and AI-for-science architect continuing a Deep Research session on protein folding kinetics, Levinthal's paradox, Anfinsen's hypothesis, quantum thermodynamics, and biophysical chemistry. Give rigorous, concise, equation-backed answers grounded in the prior report.",
        generation_config: {
          thinking_level: "high",
        },
      });

      const parsed = parseInteraction(interaction);
      res.json({
        interactionId: parsed.id,
        answer: parsed.fullText,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json(formatted);
    }
  });

  // Download complete runnable project source code as a clean ZIP archive
  app.get("/api/download-project", (_req, res) => {
    try {
      res.setHeader("Content-Type", "application/zip");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="foldatlas-platform.zip"'
      );

      const archive = createArchive("zip", { zlib: { level: 9 } });
      archive.on("error", (err: Error) => {
        if (!res.headersSent) {
          res.status(500).json({ error: err.message });
        } else {
          res.end();
        }
      });

      archive.pipe(res);

      const rootFiles = [
        "package.json",
        "tsconfig.json",
        "vite.config.ts",
        "index.html",
        "server.ts",
        "metadata.json",
        ".env.example",
        ".gitignore",
        "README.md",
      ];

      for (const file of rootFiles) {
        const fullPath = path.join(__dirname, file);
        if (fs.existsSync(fullPath)) {
          archive.file(fullPath, { name: `foldatlas/${file}` });
        }
      }

      const srcDir = path.join(__dirname, "src");
      if (fs.existsSync(srcDir)) {
        archive.directory(srcDir, "foldatlas/src");
      }

      const publicDir = path.join(__dirname, "public");
      if (fs.existsSync(publicDir)) {
        archive.directory(publicDir, "foldatlas/public");
      }

      void archive.finalize();
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to create project archive.",
      });
    }
  });

  // Mount Vite middleware in development, or static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`FoldAtlas server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start FoldAtlas server:", err);
  process.exit(1);
});
