import React, { useMemo, useState } from "react";
import { Check, Download, FileCode2, Send } from "lucide-react";
import { BLUEPRINT_LAYERS, BLUEPRINT_MODULES } from "../data/scientificCatalog";

interface BlueprintBuilderViewProps {
  selectedModuleIds: string[];
  onToggleModule: (moduleId: string) => void;
  onResetDefaults: () => void;
  onCritiqueInResearch: (prompt: string) => void;
}

export const BlueprintBuilderView: React.FC<BlueprintBuilderViewProps> = ({
  selectedModuleIds,
  onToggleModule,
  onResetDefaults,
  onCritiqueInResearch,
}) => {
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const selectedModules = useMemo(
    () => BLUEPRINT_MODULES.filter((m) => selectedModuleIds.includes(m.id)),
    [selectedModuleIds]
  );

  // Aggregate normalized 0..100 capability radar metrics + compute cost
  const metrics = useMemo(() => {
    const sums = {
      thermodynamics: 0,
      kinetics: 0,
      environment: 0,
      quantumFidelity: 0,
      scalability: 0,
    };
    let totalCompute = 0;

    for (const m of selectedModules) {
      sums.thermodynamics += m.scores.thermodynamics;
      sums.kinetics += m.scores.kinetics;
      sums.environment += m.scores.environment;
      sums.quantumFidelity += m.scores.quantumFidelity;
      sums.scalability += m.scores.scalability;
      totalCompute += m.computeCost;
    }

    const clamp100 = (v: number) => Math.min(100, Math.round(v));
    const axes = [
      { label: "THERMODYNAMICS", value: clamp100(sums.thermodynamics) },
      { label: "FOLDING KINETICS", value: clamp100(sums.kinetics) },
      { label: "ENV VARIANCE", value: clamp100(sums.environment) },
      { label: "QUANTUM / METAL", value: clamp100(sums.quantumFidelity) },
      { label: "SCALABILITY", value: clamp100(sums.scalability) },
    ];

    const computeTier =
      totalCompute <= 18
        ? "Single Workstation GPU (1× A100/H100)"
        : totalCompute <= 34
          ? "Multi-GPU Lab Node (4–8× H100)"
          : "HPC Hybrid Cluster (16–64× H100 + QM/MM Workers)";

    return { axes, totalCompute, computeTier };
  }, [selectedModules]);

  const buildMarkdownSpec = () => {
    const lines: string[] = [
      "# FoldAtlas Hybrid Quantum-Classical & AI/ML Protein Folding Architecture",
      "",
      `Generated Modules: ${selectedModules.length} of ${BLUEPRINT_MODULES.length}`,
      `Estimated Compute Tier: ${metrics.computeTier} (Load Index: ${metrics.totalCompute}/55)`,
      "",
      "## Capability Profile",
      ...metrics.axes.map((a) => `- **${a.label}**: ${a.value}/100`),
      "",
      "## Coupled Architecture Layers & Interfaces",
    ];

    for (const layer of BLUEPRINT_LAYERS) {
      const layerMods = selectedModules.filter((m) => m.layerId === layer.id);
      lines.push(`\n### ${layer.number}: ${layer.title}`);
      lines.push(`*Role*: ${layer.role}`);
      if (layerMods.length === 0) {
        lines.push("- *(No modules selected in this layer)*");
      } else {
        for (const mod of layerMods) {
          lines.push(`- **${mod.name}** (${mod.shortRole})`);
          lines.push(`  - Mechanism: ${mod.description}`);
          lines.push(`  - Coupling Interface: ${mod.couplingInterface}`);
        }
      }
    }

    lines.push(
      "\n## Environmental Pathway Coupling Contract",
      "Total effective free-energy and kinetic operator:",
      "```",
      "G_eff(r, E, t) = G_seq(r) + ΔG_env(r, T, pH, [Urea], I, Φ, redox) + ΔF_ZPE(r, T, ε)",
      "k_pathway      = κ_Q(T, γ_decoh) · (ω_w ω_b / 2π η_eff(Φ, T)) · exp(-ΔG‡_eff / k_B T)",
      "```"
    );

    return lines.join("\n");
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportMessage(`Exported ${filename}`);
    window.setTimeout(() => setExportMessage(null), 3500);
  };

  const handleCritique = () => {
    const names = selectedModules.map((m) => `- ${m.name}: ${m.shortRole}`).join("\n");
    const prompt = `Critique and validate the following hybrid Quantum Thermodynamics + Classical Biophysical Chemistry + AI/ML protein folding software architecture against 2016–2026 STEM literature:

Selected Architecture Stack (${selectedModules.length} modules, ${metrics.computeTier}):
${names}

Please evaluate:
1. Mathematical consistency of the QM/MM coupling between the Quantum Thermodynamics kernel (ZPE/tunneling/Lindblad bath) and Classical Biophysical Chemistry solvent/crowding operators.
2. Whether this stack accurately captures how external environmental variance alters folding pathways despite Anfinsen's thermodynamic hypothesis in dilute buffers.
3. Computational bottlenecks, missing failure modes, and specific 2024–2026 benchmarks (BioEmu, HDX-MS, optical tweezers transition-path times, fold-switching proteins like RfaH/KaiB) to validate this architecture.`;
    onCritiqueInResearch(prompt);
  };

  // Radar Chart SVG math
  const radarSize = 270;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const radius = 86;

  const polygonPoints = (scale: number) =>
    metrics.axes
      .map((_, i) => {
        const angle = (Math.PI * 2 * i) / metrics.axes.length - Math.PI / 2;
        const x = cx + Math.cos(angle) * radius * scale;
        const y = cy + Math.sin(angle) * radius * scale;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const dataPolygon = metrics.axes
    .map((axis, i) => {
      const angle = (Math.PI * 2 * i) / metrics.axes.length - Math.PI / 2;
      const r = radius * (axis.value / 100);
      return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Q-CBio &amp; AI-ML Software Architecture Composer</span>
            <span aria-hidden="true">·</span>
            <span>6 Coupled Multi-Scale Layers</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{selectedModules.length}/{BLUEPRINT_MODULES.length} Active Modules</span>
          </div>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            Quantum-Classical &amp; AI/ML Folding Architecture Blueprint
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Assemble a modular software simulation and neural surrogate architecture combining
            quantum thermodynamics, polarizable biophysical chemistry, and SE(3) flow matching—then
            export the technical spec or critique it with autonomous Deep Research.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Recommended Stack
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                buildMarkdownSpec(),
                "foldatlas-qcbio-architecture.md",
                "text/markdown;charset=utf-8"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export Markdown
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                JSON.stringify(
                  {
                    architecture: "FoldAtlas Q-CBio Hybrid Engine",
                    computeTier: metrics.computeTier,
                    capabilityProfile: metrics.axes,
                    modules: selectedModules,
                  },
                  null,
                  2
                ),
                "foldatlas-qcbio-blueprint.json",
                "application/json;charset=utf-8"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleCritique}
            disabled={selectedModules.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            Critique in Deep Research
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          ● {exportMessage}
        </div>
      )}

      {/* Main Split: 6-Layer Composable Stack (Left) + Capability Radar & Coupling Pipeline (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Left: 6 Architectural Layers */}
        <div className="space-y-5">
          {BLUEPRINT_LAYERS.map((layer) => {
            const layerModules = BLUEPRINT_MODULES.filter((m) => m.layerId === layer.id);
            return (
              <section
                key={layer.id}
                className="rounded-lg border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {layer.number}
                    </span>
                    <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                      {layer.title}
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500">{layer.role}</span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {layerModules.map((mod) => {
                    const active = selectedModuleIds.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => onToggleModule(mod.id)}
                        className={`flex flex-col justify-between rounded-md border p-4 text-left transition-colors ${
                          active
                            ? "border-blue-600 bg-blue-50/30"
                            : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 leading-snug">
                              {mod.name}
                            </span>
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                active
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-slate-300 bg-white"
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                            {mod.description}
                          </p>
                        </div>

                        <div className="mt-3 border-t border-slate-200/70 pt-2.5 text-[11px]">
                          <div className="text-slate-500">
                            <span className="font-semibold text-slate-700">Coupling: </span>
                            {mod.couplingInterface}
                          </div>
                          <div className="mt-1 font-mono text-slate-500">
                            Compute load: {mod.computeCost}/10 · {mod.shortRole}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Right Sticky Telemetry: Radar Chart + Data Coupling Contract */}
        <aside className="space-y-5">
          {/* 5-Axis Spider / Radar Chart */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Architecture Capability Profile
              </h3>
              <span className="font-mono text-[11px] text-slate-500">0–100 index</span>
            </div>

            <div className="mt-2 flex justify-center">
              <svg
                viewBox={`0 0 ${radarSize} ${radarSize}`}
                className="h-[260px] w-[260px]"
                role="img"
                aria-label="5-axis architecture capability radar chart"
              >
                {/* Concentric polygonal grid rings */}
                {[0.25, 0.5, 0.75, 1].map((scale) => (
                  <polygon
                    key={scale}
                    points={polygonPoints(scale)}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth={1}
                  />
                ))}

                {/* Radial Axes & Labels */}
                {metrics.axes.map((axis, i) => {
                  const angle = (Math.PI * 2 * i) / metrics.axes.length - Math.PI / 2;
                  const xEnd = cx + Math.cos(angle) * radius;
                  const yEnd = cy + Math.sin(angle) * radius;
                  const lx = cx + Math.cos(angle) * (radius + 22);
                  const ly = cy + Math.sin(angle) * (radius + 22);
                  return (
                    <g key={axis.label}>
                      <line
                        x1={cx}
                        y1={cy}
                        x2={xEnd}
                        y2={yEnd}
                        stroke="#CBD5E1"
                        strokeWidth={1}
                      />
                      <text
                        x={lx}
                        y={ly + 3}
                        textAnchor="middle"
                        className="fill-slate-600 font-mono text-[8.5px] font-medium"
                      >
                        {axis.label}
                      </text>
                    </g>
                  );
                })}

                {/* Active Coverage Polygon */}
                <polygon
                  points={dataPolygon}
                  fill="rgba(37, 99, 235, 0.16)"
                  stroke="#2563EB"
                  strokeWidth={2}
                />

                {/* Vertex dots */}
                {metrics.axes.map((axis, i) => {
                  const angle = (Math.PI * 2 * i) / metrics.axes.length - Math.PI / 2;
                  const r = radius * (axis.value / 100);
                  return (
                    <circle
                      key={axis.label}
                      cx={cx + Math.cos(angle) * r}
                      cy={cy + Math.sin(angle) * r}
                      r={3}
                      fill="#0D9488"
                      stroke="#FFFFFF"
                      strokeWidth={1}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Tabular Score Breakdown */}
            <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums">
              {metrics.axes.map((axis) => (
                <div key={axis.label} className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-600">{axis.label}</span>
                  <span className="font-semibold text-slate-900">{axis.value} / 100</span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Estimated Training &amp; Inference Compute Tier
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-900">
                {metrics.computeTier}
              </div>
              <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                Aggregate load index: {metrics.totalCompute} / 55
              </div>
            </div>
          </div>

          {/* QM/MM Environmental Coupling Flow */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Runtime QM/MM &amp; ML Coupling Cadence
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              How external environmental variance propagates across timescales in the assembled
              module:
            </p>
            <ol className="mt-3 space-y-2.5 text-xs text-slate-700">
              <li className="rounded border border-slate-200 bg-white p-2.5">
                <span className="font-mono font-semibold text-teal-700">1. fs–ps Kernel:</span>{" "}
                ML-RPMD &amp; Lindblad bath compute H-bond ΔF_ZPE, proton tunneling κ_Q, and
                quantum friction η_Q under local ε(r).
              </li>
              <li className="rounded border border-slate-200 bg-white p-2.5">
                <span className="font-mono font-semibold text-blue-700">2. ns Solvation:</span>{" "}
                Polarizable hydration field + Constant-pH/Redox update titratable charges and
                disulfide topology graph live.
              </li>
              <li className="rounded border border-slate-200 bg-white p-2.5">
                <span className="font-mono font-semibold text-slate-800">3. μs–s Kinetics:</span>{" "}
                Environment-conditioned SE(3) flow &amp; Kramers-Langevin bridge partition folding
                flux across native, trap, and metamorphic basins.
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
};
