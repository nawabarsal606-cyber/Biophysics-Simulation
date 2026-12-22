import { useCallback, useEffect, useMemo, useState } from "react";
import type { QcBioEnvState, ResearchSession, WorkspaceView } from "./types";
import { BLUEPRINT_MODULES, RESEARCH_PRESETS } from "./data/scientificCatalog";
import { DEFAULT_ENV_STATE, evaluateQcBioModel } from "./physics/qcbioEngine";
import { DeepResearchStudio } from "./components/DeepResearchStudio";
import { QcBioSimulatorView } from "./components/QcBioSimulatorView";
import { TrajectoryViewer3D } from "./components/TrajectoryViewer3D";
import { PhysicsGapsView } from "./components/PhysicsGapsView";
import { BlueprintBuilderView } from "./components/BlueprintBuilderView";
import {
  DownloadPlatformModal,
  OfflineIndicator,
} from "./components/DownloadPlatformModal";

const RESEARCH_STORAGE_KEY = "foldatlas_research_session_v1";
const BLUEPRINT_STORAGE_KEY = "foldatlas_blueprint_modules_v1";

function createInitialSession(): ResearchSession {
  return {
    id: `session-${Date.now()}`,
    title: RESEARCH_PRESETS[0].label,
    prompt: RESEARCH_PRESETS[0].prompt,
    activeInteractionId: null,
    completedReportInteractionId: null,
    phase: "idle",
    planMarkdown: "",
    reportMarkdown: "",
    images: [],
    activitySteps: [],
    followUps: [],
    error: null,
    errorHint: null,
    startedAt: null,
    updatedAt: Date.now(),
  };
}

function loadSavedSession(): ResearchSession {
  try {
    const raw = localStorage.getItem(RESEARCH_STORAGE_KEY);
    if (!raw) return createInitialSession();
    const parsed = JSON.parse(raw) as ResearchSession;
    if (!parsed || typeof parsed.prompt !== "string") return createInitialSession();
    return parsed;
  } catch {
    return createInitialSession();
  }
}

function getDefaultModuleIds(): string[] {
  return BLUEPRINT_MODULES.filter((m) => m.recommendedDefault).map((m) => m.id);
}

function loadSavedModules(): string[] {
  try {
    const raw = localStorage.getItem(BLUEPRINT_STORAGE_KEY);
    if (!raw) return getDefaultModuleIds();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : getDefaultModuleIds();
  } catch {
    return getDefaultModuleIds();
  }
}

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string }> = [
  { id: "research", label: "Research" },
  { id: "simulator", label: "Q-CBio Sim" },
  { id: "trajectory", label: "3D Trajectory" },
  { id: "physics", label: "Physics Gaps" },
  { id: "blueprint", label: "ML Blueprint" },
];

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>("research");
  const [session, setSession] = useState<ResearchSession>(loadSavedSession);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  // Shared Quantum-Classical Biophysical Environment State
  const [envState, setEnvState] = useState<QcBioEnvState>(DEFAULT_ENV_STATE);
  const simResult = useMemo(() => evaluateQcBioModel(envState), [envState]);

  // Shared Selected ML & Simulation Blueprint Modules
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>(loadSavedModules);

  // Persist research session & blueprint selection locally
  useEffect(() => {
    try {
      localStorage.setItem(RESEARCH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage quota issues for large image payloads
    }
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(BLUEPRINT_STORAGE_KEY, JSON.stringify(selectedModuleIds));
    } catch {
      // Ignore storage issues
    }
  }, [selectedModuleIds]);

  // Global background polling whenever Deep Research is actively planning, refining, or executing
  useEffect(() => {
    const shouldPoll =
      (session.phase === "planning" ||
        session.phase === "refining" ||
        session.phase === "researching") &&
      Boolean(session.activeInteractionId);

    if (!shouldPoll || !session.activeInteractionId) return;

    let cancelled = false;
    const interactionId = session.activeInteractionId;
    const currentPhase = session.phase;

    const pollOnce = async () => {
      try {
        const res = await fetch(`/api/research/${encodeURIComponent(interactionId)}`);
        const data = await res.json();
        if (cancelled) return;

        if (!res.ok) {
          setSession((prev) => ({
            ...prev,
            phase: "error",
            error: data?.error || "Failed to retrieve Deep Research status.",
            errorHint: data?.hint || null,
            updatedAt: Date.now(),
          }));
          return;
        }

        if (data.status === "completed") {
          setSession((prev) => {
            if (prev.activeInteractionId !== interactionId) return prev;
            if (currentPhase === "planning" || currentPhase === "refining") {
              return {
                ...prev,
                phase: "plan_ready",
                planMarkdown: data.fullText || prev.planMarkdown,
                activitySteps: Array.isArray(data.activitySteps)
                  ? data.activitySteps
                  : prev.activitySteps,
                error: null,
                errorHint: null,
                updatedAt: Date.now(),
              };
            }
            return {
              ...prev,
              phase: "completed",
              completedReportInteractionId: interactionId,
              reportMarkdown: data.fullText || prev.reportMarkdown,
              images: Array.isArray(data.images) ? data.images : [],
              activitySteps: Array.isArray(data.activitySteps)
                ? data.activitySteps
                : prev.activitySteps,
              error: null,
              errorHint: null,
              updatedAt: Date.now(),
            };
          });
        } else if (data.status === "failed") {
          setSession((prev) => ({
            ...prev,
            phase: "error",
            error: data.error || "Deep Research interaction failed.",
            errorHint:
              "Check API key permissions and billing status in Settings > Secrets, then retry.",
            updatedAt: Date.now(),
          }));
        } else {
          // Still in progress: update live thoughts & search steps
          setSession((prev) => {
            if (prev.activeInteractionId !== interactionId) return prev;
            return {
              ...prev,
              activitySteps: Array.isArray(data.activitySteps)
                ? data.activitySteps
                : prev.activitySteps,
              updatedAt: Date.now(),
            };
          });
        }
      } catch (err) {
        if (cancelled) return;
        setSession((prev) => ({
          ...prev,
          phase: "error",
          error: err instanceof Error ? err.message : "Network error while polling Deep Research.",
          errorHint: "Verify the development server is running and retry.",
          updatedAt: Date.now(),
        }));
      }
    };

    pollOnce();
    const interval = window.setInterval(pollOnce, 3500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [session.phase, session.activeInteractionId]);

  const handleUpdatePrompt = useCallback((prompt: string, title?: string) => {
    setSession((prev) => ({
      ...prev,
      prompt,
      title: title ?? prev.title,
      updatedAt: Date.now(),
    }));
  }, []);

  const handleStartPlan = useCallback(async (prompt: string) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/research/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSession((prev) => ({
          ...prev,
          phase: "error",
          error: data?.error || "Unable to start Deep Research planning.",
          errorHint: data?.hint || null,
          updatedAt: Date.now(),
        }));
        return;
      }

      setSession((prev) => ({
        ...prev,
        prompt,
        activeInteractionId: data.interactionId,
        completedReportInteractionId: null,
        phase: "planning",
        planMarkdown: "",
        reportMarkdown: "",
        images: [],
        activitySteps: [],
        followUps: [],
        error: null,
        errorHint: null,
        startedAt: Date.now(),
        updatedAt: Date.now(),
      }));
    } catch (err) {
      setSession((prev) => ({
        ...prev,
        phase: "error",
        error: err instanceof Error ? err.message : "Network error starting Deep Research.",
        errorHint: "Ensure the backend server is reachable and try again.",
        updatedAt: Date.now(),
      }));
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const handleRefinePlan = useCallback(
    async (feedback: string) => {
      if (!session.activeInteractionId) return;
      setIsSubmitting(true);
      try {
        const res = await fetch("/api/research/refine", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previousInteractionId: session.activeInteractionId,
            feedback,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSession((prev) => ({
            ...prev,
            phase: "error",
            error: data?.error || "Unable to refine research plan.",
            errorHint: data?.hint || null,
            updatedAt: Date.now(),
          }));
          return;
        }

        // Dynamic Thread Continuation: immediately switch to newly returned child interaction ID
        setSession((prev) => ({
          ...prev,
          activeInteractionId: data.interactionId,
          phase: "refining",
          error: null,
          errorHint: null,
          startedAt: Date.now(),
          updatedAt: Date.now(),
        }));
      } catch (err) {
        setSession((prev) => ({
          ...prev,
          phase: "error",
          error: err instanceof Error ? err.message : "Network error refining plan.",
          errorHint: null,
          updatedAt: Date.now(),
        }));
      } finally {
        setIsSubmitting(false);
      }
    },
    [session.activeInteractionId]
  );

  const handleApproveExecute = useCallback(
    async (note?: string) => {
      if (!session.activeInteractionId) return;
      setIsSubmitting(true);
      try {
        const res = await fetch("/api/research/execute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previousInteractionId: session.activeInteractionId,
            note,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSession((prev) => ({
            ...prev,
            phase: "error",
            error: data?.error || "Unable to launch autonomous Deep Research.",
            errorHint: data?.hint || null,
            updatedAt: Date.now(),
          }));
          return;
        }

        // Dynamic Thread Continuation: switch active ID to the execution child interaction
        setSession((prev) => ({
          ...prev,
          activeInteractionId: data.interactionId,
          phase: "researching",
          activitySteps: [],
          error: null,
          errorHint: null,
          startedAt: Date.now(),
          updatedAt: Date.now(),
        }));
      } catch (err) {
        setSession((prev) => ({
          ...prev,
          phase: "error",
          error: err instanceof Error ? err.message : "Network error executing research.",
          errorHint: null,
          updatedAt: Date.now(),
        }));
      } finally {
        setIsSubmitting(false);
      }
    },
    [session.activeInteractionId]
  );

  const handleAskFollowUp = useCallback(
    async (question: string) => {
      const parentId =
        session.followUps.length > 0
          ? session.followUps[session.followUps.length - 1].interactionId
          : session.completedReportInteractionId || session.activeInteractionId;

      if (!parentId) return;
      setIsFollowUpLoading(true);
      try {
        const res = await fetch("/api/research/followup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previousInteractionId: parentId,
            question,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSession((prev) => ({
            ...prev,
            error: data?.error || "Follow-up request failed.",
            errorHint: data?.hint || null,
            updatedAt: Date.now(),
          }));
          return;
        }

        setSession((prev) => ({
          ...prev,
          error: null,
          errorHint: null,
          followUps: [
            ...prev.followUps,
            {
              id: `fu-${Date.now()}`,
              question,
              answer: data.answer || "",
              interactionId: data.interactionId || parentId,
              timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
          ],
          updatedAt: Date.now(),
        }));
      } catch (err) {
        setSession((prev) => ({
          ...prev,
          error: err instanceof Error ? err.message : "Network error on follow-up.",
          errorHint: null,
          updatedAt: Date.now(),
        }));
      } finally {
        setIsFollowUpLoading(false);
      }
    },
    [session.followUps, session.completedReportInteractionId, session.activeInteractionId]
  );

  const handleResetSession = useCallback(() => {
    setSession(createInitialSession());
    setActiveView("research");
  }, []);

  const handleChangeEnv = useCallback((patch: Partial<QcBioEnvState>) => {
    setEnvState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetEnv = useCallback(() => {
    setEnvState(DEFAULT_ENV_STATE);
  }, []);

  const handleToggleModule = useCallback((moduleId: string) => {
    setSelectedModuleIds((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  }, []);

  const handleCritiqueArchitecture = useCallback((prompt: string) => {
    setSession({
      ...createInitialSession(),
      title: "Architecture Critique: Hybrid Q-CBio & AI/ML Stack",
      prompt,
    });
    setActiveView("research");
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Strict Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView("research")}
            className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            FoldAtlas
          </button>

          {/* Zone 2: Five concise single-line navigation links */}
          <nav
            aria-label="Primary workspace navigation"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? "border-blue-600 text-slate-900"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Download App
            </button>
          </div>
        </div>
      </header>

      {/* Main Active Laboratory View */}
      <main className="flex-1 bg-white">
        {activeView === "research" && (
          <DeepResearchStudio
            session={session}
            onUpdatePrompt={handleUpdatePrompt}
            onStartPlan={handleStartPlan}
            onRefinePlan={handleRefinePlan}
            onApproveExecute={handleApproveExecute}
            onAskFollowUp={handleAskFollowUp}
            onResetSession={handleResetSession}
            onNavigate={setActiveView}
            isSubmitting={isSubmitting}
            isFollowUpLoading={isFollowUpLoading}
          />
        )}

        {activeView === "simulator" && (
          <QcBioSimulatorView
            env={envState}
            sim={simResult}
            onChangeEnv={handleChangeEnv}
            onResetEnv={handleResetEnv}
            onOpen3D={() => setActiveView("trajectory")}
            onOpenBlueprint={() => setActiveView("blueprint")}
          />
        )}

        {activeView === "trajectory" && (
          <TrajectoryViewer3D
            env={envState}
            sim={simResult}
            onChangeEnv={handleChangeEnv}
          />
        )}

        {activeView === "physics" && (
          <PhysicsGapsView
            selectedModuleIds={selectedModuleIds}
            onToggleModule={handleToggleModule}
            onOpenBlueprint={() => setActiveView("blueprint")}
          />
        )}

        {activeView === "blueprint" && (
          <BlueprintBuilderView
            selectedModuleIds={selectedModuleIds}
            onToggleModule={handleToggleModule}
            onResetDefaults={() => setSelectedModuleIds(getDefaultModuleIds())}
            onCritiqueInResearch={handleCritiqueArchitecture}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-6 py-5 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>
            FoldAtlas · Protein Folding Deep Research &amp; Quantum-Classical Biophysical Workbench
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView("research")}
              className="hover:text-slate-800"
            >
              Research Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveView("simulator")}
              className="hover:text-slate-800"
            >
              Q-CBio Simulator
            </button>
            <button
              type="button"
              onClick={() => setActiveView("blueprint")}
              className="hover:text-slate-800"
            >
              Architecture Blueprint
            </button>
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="font-medium text-blue-700 hover:text-blue-800"
            >
              Download Platform (.zip)
            </button>
          </div>
        </div>
      </footer>

      <DownloadPlatformModal
        isOpen={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
