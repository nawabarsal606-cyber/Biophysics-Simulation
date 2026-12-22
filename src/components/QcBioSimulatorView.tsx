import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  FlaskConical,
  RotateCcw,
  Sliders,
  Sparkles,
} from "lucide-react";
import type {
  ProteinArchetypeId,
  QcBioEnvState,
  QcBioSimulationResult,
} from "../types";
import {
  DEFAULT_ENV_STATE,
  ENV_PROTOCOL_PRESETS,
  PROTEIN_ARCHETYPES,
  formatFoldingTime,
} from "../physics/qcbioEngine";

interface QcBioSimulatorViewProps {
  env: QcBioEnvState;
  sim: QcBioSimulationResult;
  onChangeEnv: (patch: Partial<QcBioEnvState>) => void;
  onResetEnv: () => void;
  onOpen3D: () => void;
  onOpenBlueprint: () => void;
}

export const QcBioSimulatorView: React.FC<QcBioSimulatorViewProps> = ({
  env,
  sim,
  onChangeEnv,
  onResetEnv,
  onOpen3D,
  onOpenBlueprint,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [dialysisRan, setDialysisRan] = useState(false);

  const protein = PROTEIN_ARCHETYPES[env.archetypeId];

  // Compute SVG chart bounds dynamically from current landscape points
  const chart = useMemo(() => {
    const W = 760;
    const H = 330;
    const pad = { top: 24, right: 28, bottom: 42, left: 54 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let minG = -12;
    let maxG = 8;
    for (const pt of sim.points) {
      minG = Math.min(minG, pt.gClassical, pt.gQuantum, pt.gAnfinsenIdeal, pt.gTrapBranch);
      maxG = Math.max(maxG, pt.gClassical, pt.gQuantum, pt.gAnfinsenIdeal, pt.gTrapBranch);
    }
    minG = Math.floor(minG - 1.5);
    maxG = Math.ceil(maxG + 1.5);
    const rangeG = Math.max(4, maxG - minG);

    const xOf = (q: number) => pad.left + q * plotW;
    const yOf = (g: number) => pad.top + ((maxG - g) / rangeG) * plotH;

    const toPath = (getter: (p: (typeof sim.points)[number]) => number) =>
      sim.points
        .map((p, idx) => `${idx === 0 ? "M" : "L"}${xOf(p.q).toFixed(1)},${yOf(getter(p)).toFixed(1)}`)
        .join(" ");

    // Build ticks
    const yStep = rangeG > 24 ? 6 : rangeG > 14 ? 4 : 2;
    const yTicks: number[] = [];
    for (let v = Math.ceil(minG / yStep) * yStep; v <= maxG; v += yStep) {
      yTicks.push(v);
    }

    return {
      W,
      H,
      pad,
      plotW,
      plotH,
      minG,
      maxG,
      xOf,
      yOf,
      yTicks,
      pathIdeal: toPath((p) => p.gAnfinsenIdeal),
      pathClassical: toPath((p) => p.gClassical),
      pathQuantum: toPath((p) => p.gQuantum),
      pathTrap: toPath((p) => p.gTrapBranch),
    };
  }, [sim.points]);

  const hoveredPoint = hoverIdx !== null ? sim.points[hoverIdx] : null;

  const regimeDisplay = {
    native: { glyph: "●", text: "Native Cooperative Funnel", cls: "text-emerald-700" },
    trap: { glyph: "▲", text: "Off-Pathway Kinetic Trap", cls: "text-amber-700" },
    metamorphic: { glyph: "◆", text: "Metamorphic Fold-Switch", cls: "text-blue-700" },
    unfolded: { glyph: "✖", text: "Denatured Random Coil", cls: "text-rose-700" },
  }[sim.dominantRegime];

  const handleDialysisReset = () => {
    setDialysisRan(true);
    onChangeEnv({
      ureaMolar: 0,
      temperatureK: 298,
      pH: 7.2,
      ionicStrengthMm: 150,
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Editorial Section Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quantum-Classical Biophysical Chemistry Engine</span>
            <span aria-hidden="true">·</span>
            <span>Anfinsen Reversibility vs. Environmental Pathway Variance</span>
          </div>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            Quantum-Classical Folding Landscape &amp; Environmental Perturbation Simulator
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Perturb classical solvent chemistry and quantum bath parameters to observe how external
            conditions reroute folding pathways—even when the sequence retains a valid Anfinsen
            global minimum in dilute physiological buffer.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setDialysisRan(false);
              onResetEnv();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Buffer
          </button>
          <button
            type="button"
            onClick={onOpen3D}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Inspect 3D Trajectory
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Experimental Protocol Preset Strip */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">
            Experimental Protocol Presets
          </span>
          <span className="text-xs text-slate-500">
            Select a benchmark laboratory condition to load into the Q-CBio engine
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {ENV_PROTOCOL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setDialysisRan(false);
                onChangeEnv(preset.patch);
              }}
              className="flex flex-col items-start rounded-md border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-blue-400 hover:bg-white focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <span className="text-xs font-semibold text-slate-900 leading-snug">
                {preset.name}
              </span>
              <span className="mt-1 text-[11px] leading-snug text-slate-500">
                {preset.subtitle}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetric Split Console: 340px Control Rail + Flex-1 Visualization Stage */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[350px_minmax(0,1fr)]">
        {/* LEFT RAIL: Parameter Controls */}
        <aside className="space-y-5 rounded-lg border border-slate-200 bg-slate-50 p-5">
          {/* Protein Archetype Selector */}
          <div>
            <label
              htmlFor="archetype-select"
              className="block text-xs font-semibold text-slate-800"
            >
              Polypeptide System
            </label>
            <select
              id="archetype-select"
              value={env.archetypeId}
              onChange={(e) => {
                setDialysisRan(false);
                onChangeEnv({ archetypeId: e.target.value as ProteinArchetypeId });
              }}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {Object.values(PROTEIN_ARCHETYPES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName} ({p.residues} aa)
                </option>
              ))}
            </select>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              {protein.summary}
            </p>
          </div>

          <hr className="border-slate-200" />

          {/* Classical Biophysical Chemistry Parameters */}
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <FlaskConical className="h-3.5 w-3.5 text-blue-600" />
              <span>Classical Biophysical Chemistry E(t)</span>
            </div>

            <SliderControl
              label="Temperature (T)"
              value={env.temperatureK}
              min={275}
              max={365}
              step={1}
              display={`${env.temperatureK} K (${(env.temperatureK - 273.15).toFixed(0)} °C)`}
              onChange={(v) => onChangeEnv({ temperatureK: v })}
            />

            <SliderControl
              label="Urea Denaturant [Urea]"
              value={env.ureaMolar}
              min={0}
              max={8}
              step={0.1}
              display={`${env.ureaMolar.toFixed(1)} M`}
              onChange={(v) => onChangeEnv({ ureaMolar: v })}
            />

            <SliderControl
              label="Solvent pH (Henderson-Hasselbalch)"
              value={env.pH}
              min={2.0}
              max={11.0}
              step={0.1}
              display={`pH ${env.pH.toFixed(1)}`}
              onChange={(v) => onChangeEnv({ pH: v })}
            />

            <SliderControl
              label="Ionic Strength (Debye Screening)"
              value={env.ionicStrengthMm}
              min={0}
              max={500}
              step={10}
              display={`${env.ionicStrengthMm} mM`}
              onChange={(v) => onChangeEnv({ ionicStrengthMm: v })}
            />

            <SliderControl
              label="Macromolecular Crowding (Φ)"
              value={env.crowdingGL}
              min={0}
              max={350}
              step={10}
              display={`${env.crowdingGL} g/L`}
              onChange={(v) => onChangeEnv({ crowdingGL: v })}
            />

            <SliderControl
              label="Redox Potential (Disulfide State)"
              value={env.redoxOxidizing}
              min={0}
              max={1}
              step={0.05}
              display={
                env.redoxOxidizing < 0.25
                  ? `${(env.redoxOxidizing * 100).toFixed(0)}% (Reducing / β-ME)`
                  : env.redoxOxidizing > 0.7
                    ? `${(env.redoxOxidizing * 100).toFixed(0)}% (Oxidizing / Air)`
                    : `${(env.redoxOxidizing * 100).toFixed(0)}% (Mixed Redox)`
              }
              onChange={(v) => onChangeEnv({ redoxOxidizing: v })}
            />

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-slate-200 bg-white p-2.5">
              <div>
                <div className="text-xs font-medium text-slate-900">
                  Co-Translational Ribosome Emergence
                </div>
                <div className="text-[11px] text-slate-500">
                  Vectorial N→C exit suppresses non-local kinetic traps
                </div>
              </div>
              <input
                type="checkbox"
                checked={env.coTranslational}
                onChange={(e) => onChangeEnv({ coTranslational: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-blue-600"
              />
            </label>
          </div>

          <hr className="border-slate-200" />

          {/* Quantum Thermodynamics Parameters */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Sliders className="h-3.5 w-3.5 text-teal-600" />
                <span>Quantum Thermodynamics Kernel</span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-teal-700">
                <input
                  type="checkbox"
                  checked={env.quantumCorrectionsEnabled}
                  onChange={(e) =>
                    onChangeEnv({ quantumCorrectionsEnabled: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                Active
              </label>
            </div>

            <SliderControl
              label="Open Bath Decoherence (γ_decoh)"
              value={env.bathDecoherenceGamma}
              min={0.1}
              max={2.0}
              step={0.05}
              display={`${env.bathDecoherenceGamma.toFixed(2)} γ₀`}
              disabled={!env.quantumCorrectionsEnabled}
              onChange={(v) => onChangeEnv({ bathDecoherenceGamma: v })}
            />

            <SliderControl
              label="Local Hydration Dielectric (ε)"
              value={env.solventDielectric}
              min={20}
              max={80}
              step={2}
              display={`ε = ${env.solventDielectric}`}
              onChange={(v) => onChangeEnv({ solventDielectric: v })}
            />

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-slate-200 bg-white p-2.5">
              <div>
                <div className="text-xs font-medium text-slate-900">
                  D₂O Kinetic Isotope Probe
                </div>
                <div className="text-[11px] text-slate-500">
                  Doubles proton mass, attenuating H-bond tunneling (κ_Q)
                </div>
              </div>
              <input
                type="checkbox"
                checked={env.deuteriumIsotope}
                disabled={!env.quantumCorrectionsEnabled}
                onChange={(e) => onChangeEnv({ deuteriumIsotope: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />
            </label>
          </div>
        </aside>

        {/* RIGHT STAGE: Telemetry, Multi-Pathway Landscape SVG, Flux & Anfinsen Dialysis Test */}
        <div className="space-y-6">
          {/* Top Quantitative Telemetry Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard
              label="Effective ΔG_fold (Q-CBio)"
              value={`${sim.deltaGQuantum >= 0 ? "+" : ""}${sim.deltaGQuantum.toFixed(2)}`}
              unit="kcal/mol"
              sub={`Classical: ${sim.deltaGClassical >= 0 ? "+" : ""}${sim.deltaGClassical.toFixed(2)} · ΔF_ZPE: ${sim.deltaFZpe.toFixed(2)}`}
            />
            <MetricCard
              label="Folding Time (τ_f)"
              value={formatFoldingTime(sim.foldingTimeQuantumMs)}
              unit=""
              sub={`Classical: ${formatFoldingTime(sim.foldingTimeClassicalMs)} · η/η₀: ${sim.effectiveViscosityRatio.toFixed(1)}×`}
            />
            <MetricCard
              label="Quantum Tunneling (κ_Q)"
              value={`${sim.tunnelingFactorKappa.toFixed(2)}×`}
              unit={env.deuteriumIsotope ? "D₂O" : "H₂O"}
              sub={`Barrier ΔG‡: ${sim.barrierQuantum.toFixed(2)} vs ${sim.barrierClassical.toFixed(2)} kcal/mol`}
            />
            <MetricCard
              label="Levinthal Compression"
              value={`10^${sim.levinthalCompressionLog10.toFixed(0)}`}
              unit="× faster"
              sub={`Entropy prod σ_Q: ${sim.quantumEntropyProduction.toFixed(1)} k_B`}
            />
          </div>

          {/* Primary Visualization: Free-Energy Funnel SVG */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Effective Free-Energy Landscape G_eff(Q, E)
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>{protein.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${regimeDisplay.cls}`}>
                    {regimeDisplay.glyph} {regimeDisplay.text}
                  </span>
                </div>
              </div>

              {/* Clean Chart Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-teal-600 inline-block" />
                  Quantum-Classical
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-blue-600 inline-block" />
                  Classical Only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t border-dashed border-slate-400 inline-block" />
                  Anfinsen Ideal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t border-dashed border-amber-600 inline-block" />
                  Trap Envelope
                </span>
              </div>
            </div>

            <div className="relative mt-4">
              <svg
                viewBox={`0 0 ${chart.W} ${chart.H}`}
                className="w-full h-auto select-none cursor-crosshair"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const svgX = ((e.clientX - rect.left) / rect.width) * chart.W;
                  const q = (svgX - chart.pad.left) / chart.plotW;
                  const idx = Math.round(Math.max(0, Math.min(1, q)) * 100);
                  setHoverIdx(idx);
                }}
                onMouseLeave={() => setHoverIdx(null)}
                role="img"
                aria-label="Free energy landscape plot across native contact fraction Q"
              >
                {/* Horizontal gridlines */}
                {chart.yTicks.map((tick) => {
                  const y = chart.yOf(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={chart.pad.left}
                        x2={chart.W - chart.pad.right}
                        y1={y}
                        y2={y}
                        stroke={tick === 0 ? "#94A3B8" : "#E2E8F0"}
                        strokeWidth={tick === 0 ? 1.2 : 1}
                        strokeDasharray={tick === 0 ? "3 3" : undefined}
                      />
                      <text
                        x={chart.pad.left - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        {tick > 0 ? `+${tick}` : tick}
                      </text>
                    </g>
                  );
                })}

                {/* X-axis ticks */}
                {[0, 0.25, 0.5, 0.75, 1.0].map((qTick) => {
                  const x = chart.xOf(qTick);
                  return (
                    <g key={qTick}>
                      <line
                        x1={x}
                        x2={x}
                        y1={chart.pad.top}
                        y2={chart.H - chart.pad.bottom}
                        stroke="#F1F5F9"
                        strokeWidth={1}
                      />
                      <text
                        x={x}
                        y={chart.H - chart.pad.bottom + 16}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        Q={qTick.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {/* Axis Titles */}
                <text
                  x={15}
                  y={chart.pad.top + chart.plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90, 15, ${chart.pad.top + chart.plotH / 2})`}
                  className="fill-slate-500 text-[11px] font-medium"
                >
                  Free Energy G (kcal/mol)
                </text>
                <text
                  x={chart.pad.left + chart.plotW / 2}
                  y={chart.H - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px] font-medium"
                >
                  Reaction Coordinate: Native Contact Fraction Q (0 = Unfolded Coil → 1 = Native Fold)
                </text>

                {/* Curves */}
                <path
                  d={chart.pathIdeal}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                />
                <path
                  d={chart.pathTrap}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth={1.4}
                  strokeDasharray="3 3"
                  opacity={0.85}
                />
                <path
                  d={chart.pathClassical}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth={2}
                />
                <path
                  d={chart.pathQuantum}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                />

                {/* Key Basin Labels */}
                <text
                  x={chart.xOf(0.05)}
                  y={chart.yOf(0) - 8}
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  Unfolded (U)
                </text>
                <text
                  x={chart.xOf(0.46)}
                  y={chart.yOf(sim.points[46].gQuantum) - 10}
                  textAnchor="middle"
                  className="fill-slate-700 font-mono text-[10px] font-medium"
                >
                  TS‡ ({sim.barrierQuantum.toFixed(1)})
                </text>
                <text
                  x={chart.xOf(0.95)}
                  y={Math.min(chart.H - chart.pad.bottom - 6, chart.yOf(sim.points[100].gQuantum) - 10)}
                  textAnchor="end"
                  className="fill-teal-700 font-mono text-[10px] font-medium"
                >
                  Native (N)
                </text>

                {/* Hover Crosshair */}
                {hoveredPoint && (
                  <g>
                    <line
                      x1={chart.xOf(hoveredPoint.q)}
                      x2={chart.xOf(hoveredPoint.q)}
                      y1={chart.pad.top}
                      y2={chart.H - chart.pad.bottom}
                      stroke="#475569"
                      strokeWidth={1}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={chart.xOf(hoveredPoint.q)}
                      cy={chart.yOf(hoveredPoint.gQuantum)}
                      r={4}
                      fill="#0D9488"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                    <circle
                      cx={chart.xOf(hoveredPoint.q)}
                      cy={chart.yOf(hoveredPoint.gClassical)}
                      r={3.5}
                      fill="#2563EB"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </g>
                )}
              </svg>

              {/* Monospace Coordinate Readout Bar */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs tabular-nums text-slate-700">
                {hoveredPoint ? (
                  <>
                    <span>Q = {hoveredPoint.q.toFixed(2)}</span>
                    <span className="text-teal-700">
                      G_quantum = {hoveredPoint.gQuantum.toFixed(2)} kcal/mol
                    </span>
                    <span className="text-blue-700">
                      G_classical = {hoveredPoint.gClassical.toFixed(2)} kcal/mol
                    </span>
                    <span className="text-slate-500">
                      G_ideal = {hoveredPoint.gAnfinsenIdeal.toFixed(2)} kcal/mol
                    </span>
                  </>
                ) : (
                  <span className="text-slate-500">
                    Move cursor across the landscape to inspect exact Q-coordinate energies (kcal/mol)
                  </span>
                )}
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              {sim.mechanisticDiagnosis}
            </p>
          </div>

          {/* Bottom Split: Non-Equilibrium Pathway Flux + Anfinsen Dialysis Recovery Assay */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Pathway Flux Partitioning */}
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Kinetic Pathway Flux Partitioning
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  Master-Equation Steady Flux
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                <FluxBar
                  label="Pathway A · Native Cooperative Funnel"
                  pct={sim.pathwayFlux.nativePct}
                  barClass="bg-emerald-600"
                />
                <FluxBar
                  label="Pathway B · Kinetic Trap / Molten Globule"
                  pct={sim.pathwayFlux.kineticTrapPct}
                  barClass="bg-amber-500"
                />
                <FluxBar
                  label="Pathway C · Metamorphic Fold-Switch"
                  pct={sim.pathwayFlux.metamorphicPct}
                  barClass="bg-blue-600"
                />
                <FluxBar
                  label="Unfolded Random Coil Ensemble"
                  pct={sim.pathwayFlux.unfoldedPct}
                  barClass="bg-rose-500"
                />
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                External crowding, viscosity (η/η₀ = {sim.effectiveViscosityRatio.toFixed(1)}×),
                and dielectric mismatch alter barrier ratios faster than equilibrium minima—explaining
                why identical sequences diverge kinetically across environments.
              </div>
            </div>

            {/* Anfinsen Dialysis Reversibility Assay */}
            <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Anfinsen Dialysis Recovery Assay
                  </h3>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      sim.anfinsenRecovery.recoversOnDialysis
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {sim.anfinsenRecovery.recoversOnDialysis
                      ? "● Reversible"
                      : "▲ Kinetically Arrested"}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                  {sim.anfinsenRecovery.explanation}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <div className="text-[11px] text-slate-500">Projected Native Yield</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900">
                      {sim.anfinsenRecovery.recoveredNativePct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <div className="text-[11px] text-slate-500">Residual Trapped Fraction</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900">
                      {sim.anfinsenRecovery.trappedResidualPct.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleDialysisReset}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  Dialyze to Physiological Buffer
                </button>
                <button
                  type="button"
                  onClick={onOpenBlueprint}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  Inspect Q-CBio Architecture
                </button>
                {dialysisRan && (
                  <span className="text-xs font-medium text-emerald-700">
                    Dialysis applied (0 M urea, 298 K, pH 7.2)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  display,
  disabled,
  onChange,
}) => (
  <div className={disabled ? "opacity-50" : ""}>
    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-mono text-[11px] font-medium tabular-nums text-slate-900">
        {display}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="lab-slider"
    />
  </div>
);

interface MetricCardProps {
  label: string;
  value: string;
  unit: string;
  sub: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, unit, sub }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-4">
    <div className="text-[11px] font-medium text-slate-500">{label}</div>
    <div className="mt-1.5 flex items-baseline gap-1.5">
      <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
        {value}
      </span>
      {unit && (
        <span className="font-mono text-xs text-slate-500">{unit}</span>
      )}
    </div>
    <div className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500 truncate">
      {sub}
    </div>
  </div>
);

interface FluxBarProps {
  label: string;
  pct: number;
  barClass: string;
}

const FluxBar: React.FC<FluxBarProps> = ({ label, pct, barClass }) => (
  <div>
    <div className="mb-1 flex items-center justify-between text-xs">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-mono font-semibold tabular-nums text-slate-900">
        {pct.toFixed(1)}%
      </span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all duration-200 ${barClass}`}
        style={{ width: `${Math.max(1, Math.min(100, pct))}%` }}
      />
    </div>
  </div>
);

export { DEFAULT_ENV_STATE };
