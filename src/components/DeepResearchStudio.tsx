import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Globe,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import type { ResearchSession, WorkspaceView } from "../types";
import {
  BASELINE_SYNTHESIS_SECTIONS,
  RESEARCH_PRESETS,
} from "../data/scientificCatalog";

interface DeepResearchStudioProps {
  session: ResearchSession;
  onUpdatePrompt: (prompt: string, title?: string) => void;
  onStartPlan: (prompt: string) => Promise<void>;
  onRefinePlan: (feedback: string) => Promise<void>;
  onApproveExecute: (note?: string) => Promise<void>;
  onAskFollowUp: (question: string) => Promise<void>;
  onResetSession: () => void;
  onNavigate: (view: WorkspaceView) => void;
  isSubmitting: boolean;
  isFollowUpLoading: boolean;
}

export const DeepResearchStudio: React.FC<DeepResearchStudioProps> = ({
  session,
  onUpdatePrompt,
  onStartPlan,
  onRefinePlan,
  onApproveExecute,
  onAskFollowUp,
  onResetSession,
  onNavigate,
  isSubmitting,
  isFollowUpLoading,
}) => {
  const [refineInput, setRefineInput] = useState("");
  const [followUpInput, setFollowUpInput] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);

  const isPolling =
    session.phase === "planning" ||
    session.phase === "refining" ||
    session.phase === "researching";

  useEffect(() => {
    if (!isPolling || !session.startedAt) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - (session.startedAt ?? Date.now())) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [isPolling, session.startedAt]);

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleDownloadReport = () => {
    const content = session.reportMarkdown || session.planMarkdown;
    if (!content) return;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "foldatlas-deep-research-report.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmitRefine = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = refineInput.trim();
    if (!text || isSubmitting) return;
    setRefineInput("");
    await onRefinePlan(text);
  };

  const handleSubmitFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || isFollowUpLoading) return;
    setFollowUpInput("");
    await onAskFollowUp(q);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Editorial Hero Header */}
      <div className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Autonomous Literature Synthesis</span>
            <span aria-hidden="true">·</span>
            <span>Collaborative Plan Review</span>
            <span aria-hidden="true">·</span>
            <span>2016–2026 STEM Journals &amp; Biophysical Physics</span>
          </div>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900 leading-[1.12]">
            Levinthal&apos;s Paradox, Anfinsen&apos;s Dogma &amp; Quantum-Classical Folding
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Investigate why sequence-encoded folding pathways shift across physical environments,
            run autonomous multi-step Deep Research across the last decade of biophysics literature,
            and test mechanisms live in our coupled Q-CBio simulator and 3D trajectory workbench.
          </p>
        </div>

        {/* Direct Workbench Instrument Links */}
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold text-slate-800">
            Interactive Laboratory Modules
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate("simulator")}
              className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700"
            >
              <span>Q-CBio Sim</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("trajectory")}
              className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700"
            >
              <span>3D Trajectory</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("physics")}
              className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700"
            >
              <span>Physics Gaps</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("blueprint")}
              className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-blue-500 hover:text-blue-700"
            >
              <span>ML Blueprint</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Research Studio Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Primary Column: Brief / Collaborative Plan / Final Cited Report */}
        <div className="space-y-6">
          {/* Error Banner (Honest Propagation, Zero Fake Fallbacks) */}
          {session.error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-rose-900">
                    Deep Research Request Could Not Complete
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-rose-800">
                    {session.error}
                  </p>
                  {session.errorHint && (
                    <p className="mt-2 text-xs font-medium text-rose-900">
                      {session.errorHint}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onStartPlan(session.prompt)}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry Deep Research
                    </button>
                    <button
                      type="button"
                      onClick={onResetSession}
                      className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-50"
                    >
                      Return to Brief Editor
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Phase 1: Editable Research Brief Composer (Idle or Error) */}
          {(session.phase === "idle" || session.phase === "error") && (
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Step 1. Configure Autonomous Deep Research Brief
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    The agent will first propose a structured research plan for your review and
                    refinement before launching the full 2016–2026 literature synthesis.
                  </p>
                </div>
              </div>

              {/* Preset Selector Buttons */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {RESEARCH_PRESETS.map((preset) => {
                  const isActive = session.prompt.trim() === preset.prompt.trim();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdatePrompt(preset.prompt, preset.label)}
                      className={`rounded-md border p-3 text-left transition-colors ${
                        isActive
                          ? "border-blue-600 bg-blue-50/40"
                          : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        {preset.label}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-slate-500">
                        {preset.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label
                  htmlFor="research-brief-input"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Research Prompt
                </label>
                <textarea
                  id="research-brief-input"
                  rows={10}
                  value={session.prompt}
                  onChange={(e) => onUpdatePrompt(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
                  placeholder="Enter your protein folding research questions..."
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Workflow: Draft Collaborative Plan → Refine Scope → Autonomous Web Search &amp; Cited Report
                </span>
                <button
                  type="button"
                  onClick={() => onStartPlan(session.prompt)}
                  disabled={isSubmitting || session.prompt.trim().length < 15}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Submitting Plan Request...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Draft Collaborative Research Plan
                    </>
                  )}
                </button>
              </div>
            </section>
          )}

          {/* Phase 2: Collaborative Plan Review & Iterative Refinement */}
          {(session.phase === "plan_ready" || session.phase === "refining") && (
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs font-semibold text-blue-700">
                    Collaborative Planning · Review &amp; Refine Before Execution
                  </div>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                    Proposed Deep Research Plan
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApproveExecute()}
                    disabled={isSubmitting || session.phase === "refining"}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Run Deep Research
                  </button>
                </div>
              </div>

              {session.phase === "refining" ? (
                <div className="py-10 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-600" />
                  <div className="mt-3 text-sm font-medium text-slate-900">
                    Updating research plan with your feedback...
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-500">
                    Elapsed {formatElapsed(elapsedSec)}
                  </div>
                </div>
              ) : (
                <>
                  <div className="journal-prose mt-5">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {session.planMarkdown}
                    </ReactMarkdown>
                  </div>

                  {/* Refinement Form */}
                  <form
                    onSubmit={handleSubmitRefine}
                    className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4"
                  >
                    <label
                      htmlFor="refine-plan-input"
                      className="block text-xs font-semibold text-slate-800"
                    >
                      Request Plan Adjustments (Optional)
                    </label>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="refine-plan-input"
                        type="text"
                        value={refineInput}
                        onChange={(e) => setRefineInput(e.target.value)}
                        placeholder="e.g., Emphasize BioEmu, co-translational ribosomal forces, and H-bond proton tunneling..."
                        className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isSubmitting || !refineInput.trim()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Revise Plan
                      </button>
                    </div>
                  </form>
                </>
              )}
            </section>
          )}

          {/* Phase 2.5 / 3: Active Execution Progress Card */}
          {(session.phase === "planning" || session.phase === "researching") && (
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {session.phase === "planning"
                        ? "Drafting Collaborative Research Plan"
                        : "Autonomous Deep Research in Progress"}
                    </h2>
                    <div className="text-xs text-slate-500">
                      {session.phase === "planning"
                        ? "Structuring literature scope across quantum thermodynamics, biophysical chemistry, and ML..."
                        : "Querying 2016–2026 STEM journals, preprints, and biophysical reports. You may explore other tabs while this runs."}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-xs tabular-nums text-slate-600">
                  Elapsed: {formatElapsed(elapsedSec)}
                </div>
              </div>

              {/* Live Proof-of-Work Timeline from interaction.steps */}
              <div className="mt-4 space-y-2.5">
                {session.activitySteps.length === 0 ? (
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    Waiting for initial agent reasoning thoughts and search queries...
                  </div>
                ) : (
                  session.activitySteps.slice(-10).map((step) => (
                    <div
                      key={step.id}
                      className="flex items-start gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <span className="mt-0.5 text-slate-500">
                        {step.kind === "search" ? (
                          <Search className="h-3.5 w-3.5 text-blue-600" />
                        ) : step.kind === "url" ? (
                          <Globe className="h-3.5 w-3.5 text-teal-600" />
                        ) : (
                          <BookOpen className="h-3.5 w-3.5 text-slate-600" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-800">{step.label}</div>
                        <div className="mt-0.5 leading-relaxed text-slate-600 break-words">
                          {step.detail}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* Phase 4: Completed Cited Research Report + Generated Visuals + Follow-Up Q&A */}
          {session.phase === "completed" && (
            <div className="space-y-6">
              <article className="rounded-lg border border-slate-200 bg-white p-6 lg:p-8">
                <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
                      <span>● Autonomous Deep Research Completed</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">
                        {session.activitySteps.length} reasoning &amp; search steps
                      </span>
                    </div>
                    <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                      Synthesized Literature Report &amp; Architecture Recommendations
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Report (.md)
                    </button>
                    <button
                      type="button"
                      onClick={onResetSession}
                      className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                    >
                      New Brief
                    </button>
                  </div>
                </div>

                {/* Agent-generated charts/visualizations if returned */}
                {session.images.length > 0 && (
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {session.images.map((img, i) => (
                      <figure
                        key={i}
                        className="overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-2"
                      >
                        <img
                          src={`data:${img.mimeType};base64,${img.data}`}
                          alt={`Deep Research generated visualization ${i + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto rounded"
                        />
                        <figcaption className="mt-2 px-1 text-[11px] font-mono text-slate-500">
                          Figure {i + 1} · Generated analytical visualization
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}

                <div className="journal-prose mt-6">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {session.reportMarkdown}
                  </ReactMarkdown>
                </div>
              </article>

              {/* Chained Follow-Up Q&A via Gemini 4 Neon */}
              <section className="rounded-lg border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Continue Interrogation (Chained Follow-Up)
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Ask targeted follow-up questions about specific equations, papers, or simulation
                  components without restarting the full web search.
                </p>

                {session.followUps.length > 0 && (
                  <div className="mt-4 space-y-4">
                    {session.followUps.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-md border border-slate-200 bg-white p-4"
                      >
                        <div className="text-xs font-semibold text-blue-700">
                          Question · {item.timestamp}
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-900">
                          {item.question}
                        </div>
                        <div className="journal-prose mt-3 border-t border-slate-100 pt-3">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {item.answer}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSubmitFollowUp} className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="Ask a follow-up question on the report or Q-CBio architecture..."
                    className="flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isFollowUpLoading || !followUpInput.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {isFollowUpLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Synthesizing...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Ask Follow-Up
                      </>
                    )}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* Foundational Biophysical Reference Synthesis (Always accessible below brief/report) */}
          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="border-b border-slate-100 pb-4">
              <div className="text-xs text-slate-500">
                Foundational Reference Synthesis · Pre-Loaded Domain Framework
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                Core Answers: Anfinsen Reversibility, Environmental Variance &amp; The Folding Bottleneck
              </h2>
            </div>

            <div className="mt-5 divide-y divide-slate-100">
              {BASELINE_SYNTHESIS_SECTIONS.map((sec) => (
                <div key={sec.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {sec.number}.
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">{sec.title}</h3>
                  </div>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-slate-800 max-w-[72ch]">
                    {sec.summary}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 pl-5 list-disc text-sm leading-relaxed text-slate-600 max-w-[72ch]">
                    {sec.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Live Activity Ledger & Workbench Guide */}
        <aside className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Research Session Ledger
              </h3>
              <span className="font-mono text-[11px] text-slate-500">
                {session.phase === "idle"
                  ? "Ready"
                  : session.phase === "plan_ready"
                    ? "Awaiting Approval"
                    : session.phase === "completed"
                      ? "Completed"
                      : session.phase === "error"
                        ? "Attention Needed"
                        : "Running"}
              </span>
            </div>

            <div className="mt-3 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <span>Execution Mode</span>
                <span className="font-medium text-slate-900">Collaborative Planning</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <span>Observed Steps</span>
                <span className="font-mono font-medium tabular-nums text-slate-900">
                  {session.activitySteps.length}
                </span>
              </div>
              <div className="flex items-center justify-between pb-1">
                <span>Follow-Up Turns</span>
                <span className="font-mono font-medium tabular-nums text-slate-900">
                  {session.followUps.length}
                </span>
              </div>
            </div>

            {session.activitySteps.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-3">
                <div className="text-[11px] font-semibold text-slate-700">
                  Recent Reasoning &amp; Search Log
                </div>
                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {session.activitySteps.slice(-8).map((step) => (
                    <div
                      key={step.id}
                      className="rounded border border-slate-200 bg-white p-2.5 text-[11px]"
                    >
                      <div className="font-semibold text-slate-800">{step.label}</div>
                      <div className="mt-0.5 text-slate-600 line-clamp-3">{step.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Explore the Coupled Simulation Stack
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              While autonomous literature synthesis executes, test the underlying biophysical
              mechanisms interactively:
            </p>
            <div className="mt-3 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => onNavigate("simulator")}
                className="flex w-full items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-blue-500 hover:bg-white"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    1. Q-CBio Environmental Simulator
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    Compare Classical vs. Quantum-Corrected funnels &amp; run Anfinsen dialysis tests.
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("trajectory")}
                className="flex w-full items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-blue-500 hover:bg-white"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    2. 3D Trajectory &amp; Contact Matrix
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    Scrub 3D backbone collapse, disulfides, hydration dipoles &amp; Cα contact maps.
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("blueprint")}
                className="flex w-full items-start justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-blue-500 hover:bg-white"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    3. Quantum-Classical &amp; ML Blueprint
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    Compose &amp; export the 6-layer software architecture spec as Markdown or JSON.
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
