import type {
  LandscapePoint,
  ProteinArchetype,
  ProteinArchetypeId,
  QcBioEnvState,
  QcBioSimulationResult,
} from "../types";

export const PROTEIN_ARCHETYPES: Record<ProteinArchetypeId, ProteinArchetype> = {
  rnase_a: {
    id: "rnase_a",
    name: "Bovine Pancreatic Ribonuclease A (RNase A)",
    shortName: "RNase A",
    residues: 124,
    classification: "Classic Anfinsen Reversible Enzyme (4 Disulfides)",
    anfinsenReversible: true,
    baselineDeltaG: -9.4,
    baselineBarrier: 4.8,
    trapDepth: 2.2,
    metamorphicGap: 6.8,
    disulfidePairs: [
      [5, 21],
      [11, 29],
      [17, 34],
      [25, 39],
    ],
    isoelectricPoint: 9.4,
    heatCapacityDeltaCp: 1.42,
    ureaMValue: 1.38,
    quantumHBondCount: 42,
    summary:
      "Anfinsen's 1961–1973 benchmark enzyme. Under dilute buffer with gentle air oxidation, its four native disulfide bridges reform reversibly; premature oxidation in urea scrambles disulfides into inactive kinetic traps.",
  },
  rfah: {
    id: "rfah",
    name: "E. coli Transcription Factor RfaH (CTD)",
    shortName: "RfaH Metamorphic",
    residues: 162,
    classification: "Fold-Switching / Metamorphic Protein (α-Hairpin ↔ β-Barrel)",
    anfinsenReversible: false,
    baselineDeltaG: -7.6,
    baselineBarrier: 5.5,
    trapDepth: 3.1,
    metamorphicGap: 1.1,
    disulfidePairs: [],
    isoelectricPoint: 7.8,
    heatCapacityDeltaCp: 1.18,
    ureaMValue: 1.15,
    quantumHBondCount: 38,
    summary:
      "Defies strict 1:1 sequence-to-structure dogma: the exact same C-terminal sequence adopts an all-α helical hairpin when auto-inhibited, then refolds completely into an all-β SH3 barrel upon environmental/partner trigger.",
  },
  tim_barrel: {
    id: "tim_barrel",
    name: "Triosephosphate Isomerase (TIM Barrel)",
    shortName: "TIM Barrel",
    residues: 248,
    classification: "Large Complex Topology (Co-Translational / Chaperone-Sensitive)",
    anfinsenReversible: false,
    baselineDeltaG: -11.2,
    baselineBarrier: 6.9,
    trapDepth: 5.6,
    metamorphicGap: 5.4,
    disulfidePairs: [[14, 33]],
    isoelectricPoint: 6.5,
    heatCapacityDeltaCp: 2.35,
    ureaMValue: 1.85,
    quantumHBondCount: 74,
    summary:
      "High contact-order (β/α)8 barrel that readily collapses into off-pathway kinetic traps and aggregates when refolded from bulk denaturant, unless guided by co-translational ribosomal emergence or GroEL/ES.",
  },
  villin_hp35: {
    id: "villin_hp35",
    name: "Villin Headpiece Subdomain (HP35)",
    shortName: "Villin HP35",
    residues: 35,
    classification: "Ultrafast Microsecond Downhill Folder (3-Helix Bundle)",
    anfinsenReversible: true,
    baselineDeltaG: -5.8,
    baselineBarrier: 2.1,
    trapDepth: 0.9,
    metamorphicGap: 5.9,
    disulfidePairs: [],
    isoelectricPoint: 8.6,
    heatCapacityDeltaCp: 0.48,
    ureaMValue: 0.78,
    quantumHBondCount: 19,
    summary:
      "Benchmark ultrafast folder (~4.3 μs) illustrating Levinthal funnel bias: strong local α-helical bias and aromatic hydrophobic core packing eliminate deep kinetic traps across broad buffers.",
  },
};

export const DEFAULT_ENV_STATE: QcBioEnvState = {
  archetypeId: "rnase_a",
  temperatureK: 298,
  ureaMolar: 0.0,
  pH: 7.2,
  ionicStrengthMm: 150,
  crowdingGL: 0,
  redoxOxidizing: 0.85,
  coTranslational: false,
  quantumCorrectionsEnabled: true,
  bathDecoherenceGamma: 0.55,
  solventDielectric: 78,
  deuteriumIsotope: false,
};

export interface EnvProtocolPreset {
  id: string;
  name: string;
  subtitle: string;
  patch: Partial<QcBioEnvState>;
}

export const ENV_PROTOCOL_PRESETS: EnvProtocolPreset[] = [
  {
    id: "anfinsen_dilute",
    name: "Anfinsen Dialysis Buffer",
    subtitle: "Dilute 298 K, 0 M urea, physiological pH & gentle air oxidation",
    patch: {
      archetypeId: "rnase_a",
      temperatureK: 298,
      ureaMolar: 0,
      pH: 7.2,
      ionicStrengthMm: 150,
      crowdingGL: 0,
      redoxOxidizing: 0.88,
      coTranslational: false,
      quantumCorrectionsEnabled: true,
      bathDecoherenceGamma: 0.55,
      solventDielectric: 78,
      deuteriumIsotope: false,
    },
  },
  {
    id: "anfinsen_denature",
    name: "8M Urea + β-ME Denaturation",
    subtitle: "Full unfolding & disulfide cleavage (Anfinsen Step 1)",
    patch: {
      archetypeId: "rnase_a",
      temperatureK: 300,
      ureaMolar: 8.0,
      pH: 7.4,
      ionicStrengthMm: 100,
      crowdingGL: 0,
      redoxOxidizing: 0.05,
      coTranslational: false,
    },
  },
  {
    id: "cytosol_crowding",
    name: "Crowded Cytosol (Kinetic Trap)",
    subtitle: "300 g/L macromolecules, TIM Barrel without ribosome guidance",
    patch: {
      archetypeId: "tim_barrel",
      temperatureK: 310,
      ureaMolar: 0,
      pH: 7.1,
      ionicStrengthMm: 160,
      crowdingGL: 300,
      redoxOxidizing: 0.25,
      coTranslational: false,
      solventDielectric: 48,
      bathDecoherenceGamma: 1.35,
    },
  },
  {
    id: "ribosome_rescue",
    name: "Co-Translational Ribosome Rescue",
    subtitle: "Same crowded TIM Barrel with vectorial N→C ribosomal emergence",
    patch: {
      archetypeId: "tim_barrel",
      temperatureK: 310,
      ureaMolar: 0,
      pH: 7.1,
      ionicStrengthMm: 160,
      crowdingGL: 300,
      redoxOxidizing: 0.25,
      coTranslational: true,
      solventDielectric: 54,
      bathDecoherenceGamma: 0.85,
    },
  },
  {
    id: "rfah_fold_switch",
    name: "Metamorphic Fold-Switch (RfaH)",
    subtitle: "Low dielectric & electrostatic trigger flips α-hairpin to β-barrel",
    patch: {
      archetypeId: "rfah",
      temperatureK: 305,
      ureaMolar: 0.4,
      pH: 6.2,
      ionicStrengthMm: 45,
      crowdingGL: 180,
      redoxOxidizing: 0.5,
      coTranslational: false,
      solventDielectric: 34,
      bathDecoherenceGamma: 0.45,
    },
  },
  {
    id: "cold_denaturation",
    name: "Cold Denaturation & Quantum KIE",
    subtitle: "276 K hydrophobic ΔCp inversion + D2O tunneling suppression",
    patch: {
      archetypeId: "rnase_a",
      temperatureK: 276,
      ureaMolar: 2.2,
      pH: 4.5,
      ionicStrengthMm: 80,
      crowdingGL: 20,
      redoxOxidizing: 0.7,
      quantumCorrectionsEnabled: true,
      deuteriumIsotope: true,
      bathDecoherenceGamma: 0.3,
    },
  },
];

const R_KCAL = 0.001987204; // kcal / (mol · K)

/**
 * Evaluates the Quantum Thermodynamics + Classical Biophysical Chemistry (Q-CBio)
 * reduced-order folding free-energy landscape and non-equilibrium pathway flux.
 */
export function evaluateQcBioModel(env: QcBioEnvState): QcBioSimulationResult {
  const protein = PROTEIN_ARCHETYPES[env.archetypeId];
  const T = env.temperatureK;
  const kT = R_KCAL * T; // ~0.592 kcal/mol at 298 K
  const T0 = 298.15;

  // 1. Classical Biophysical Chemistry Perturbations
  // (a) Gibbs-Helmholtz stability with hydrophobic ΔCp (captures BOTH heat & cold denaturation)
  const dT = T - T0;
  const gibbsThermalShift =
    protein.heatCapacityDeltaCp * (dT - T * Math.log(T / T0)) +
    0.042 * dT * Math.max(0, dT / 20);
  // Note: ΔCp * (dT - T ln(T/T0)) is always <= 0, so subtracting it destabilizes at both high and low T
  const thermalDestabilization =
    -protein.heatCapacityDeltaCp * (dT - T * Math.log(T / T0)) * 2.15 +
    Math.max(0, T - 322) * 0.24;

  // (b) Tanford-Bolen denaturant transfer free energy: +m * [Urea]
  const ureaShift = protein.ureaMValue * env.ureaMolar;

  // (c) Henderson-Hasselbalch pH charge repulsion + Debye-Hückel ionic screening
  const phDeviation = Math.abs(env.pH - 7.0);
  const debyeScreening = 1 / (1 + Math.sqrt(env.ionicStrengthMm / 120));
  const electrostaticShift =
    0.34 * phDeviation * phDeviation * (0.45 + 0.9 * debyeScreening);

  // (d) Scaled-particle macromolecular crowding: stabilizes compact states (both native AND compact traps!)
  const crowdingFraction = env.crowdingGL / 350;
  const crowdingNativeStabilization = -2.4 * crowdingFraction;
  const crowdingTrapStabilization = -4.2 * crowdingFraction * crowdingFraction - 1.5 * crowdingFraction;

  // (e) Disulfide redox chemistry (crucial for RNase A)
  const hasDisulfides = protein.disulfidePairs.length > 0;
  let redoxShift = 0;
  let scrambledDisulfidePenalty = 0;
  if (hasDisulfides) {
    // Low redox (beta-ME) cleaves native disulfides -> destabilizes native state
    redoxShift = (1 - env.redoxOxidizing) * (protein.disulfidePairs.length * 1.15);
    // High oxidation IN presence of denaturant or crowding locks non-native scrambled disulfides!
    if (env.redoxOxidizing > 0.6 && (env.ureaMolar > 2.0 || env.crowdingGL > 180)) {
      scrambledDisulfidePenalty = 2.6 * env.redoxOxidizing;
    }
  }

  // (f) Dielectric mismatch effect on internal H-bond & electrostatic balance
  const dielectricDelta = (78 - env.solventDielectric) / 58; // 0 in bulk water, 1 at eps=20
  const dielectricTrapBoost = dielectricDelta * 1.85;

  // Classical net folding free energy ΔG_classical (negative = native favored)
  const deltaGClassical =
    protein.baselineDeltaG +
    thermalDestabilization +
    ureaShift +
    electrostaticShift +
    crowdingNativeStabilization +
    redoxShift;

  // 2. Quantum Thermodynamics Corrections
  // (a) Zero-point vibrational free energy ΔF_ZPE across cooperative H-bond networks
  // Stronger at lower temperatures and lower solvent dielectric; reduced in D2O due to heavier deuteron mass
  const massFactor = env.deuteriumIsotope ? 0.71 : 1.0; // sqrt(m_H / m_D) ≈ 0.707
  const hbondScale = protein.quantumHBondCount / 40;
  const coherenceFactor = 1 / (1 + 0.65 * env.bathDecoherenceGamma);

  const deltaFZpeRaw =
    -0.88 * hbondScale * massFactor * (T0 / T) * (0.75 + 0.45 * dielectricDelta);

  // (b) WKB / Ring-Polymer Proton Tunneling Transmission Factor κ_Q
  // Modulates transition-state barrier crossing across cooperative H-bond / proton-relay nucleation
  const rawTunnelingBoost =
    0.55 *
    massFactor *
    coherenceFactor *
    Math.pow(T0 / T, 1.35) *
    (1 + 0.35 * dielectricDelta) *
    Math.max(0.2, 1 - env.ureaMolar / 10);

  const tunnelingFactorKappa = env.quantumCorrectionsEnabled
    ? 1 + rawTunnelingBoost * 2.4
    : 1.0;

  // Effective quantum barrier lowering ΔΔG‡_Q = -kT ln(κ_Q) + coherence modulation
  const quantumBarrierReduction = env.quantumCorrectionsEnabled
    ? kT * Math.log(tunnelingFactorKappa) + 0.38 * coherenceFactor * massFactor
    : 0;

  const deltaFZpe = env.quantumCorrectionsEnabled ? deltaFZpeRaw : 0;
  const deltaGQuantum = deltaGClassical + deltaFZpe;

  // 3. Activation Barriers & Kramers-Langevin Viscosity Damping
  const coTransRescue = env.coTranslational ? 0.52 : 1.0; // Ribosome suppresses non-local trap barriers by ~48%
  const barrierClassical = Math.max(
    0.9,
    protein.baselineBarrier +
      0.32 * ureaShift +
      0.28 * electrostaticShift +
      0.75 * crowdingFraction * (env.coTranslational ? 0.4 : 1.35) +
      0.45 * scrambledDisulfidePenalty -
      (env.coTranslational ? 1.25 : 0)
  );
  const barrierQuantum = Math.max(0.65, barrierClassical - quantumBarrierReduction);

  // Kramers solvent + internal friction viscosity ratio η_eff / η_0
  const effectiveViscosityRatio =
    Math.exp(2.1 * crowdingFraction) *
    Math.pow(T0 / T, 1.6) *
    (1 + 0.45 * env.bathDecoherenceGamma);

  // Kramers escape time: τ_f = τ_0 * (η_eff / η_0) * exp(ΔG‡ / kT) / κ_Q
  const tau0Ms = 0.00018 * Math.pow(protein.residues / 35, 0.75); // speed limit ~0.2-1 μs
  const foldingTimeClassicalMs =
    tau0Ms * effectiveViscosityRatio * Math.exp(barrierClassical / kT);
  const foldingTimeQuantumMs =
    (tau0Ms * effectiveViscosityRatio * Math.exp(barrierQuantum / kT)) /
    tunnelingFactorKappa;

  // Levinthal compression: log10(10^(0.8 * N) / (tau_f / 1e-10 s))
  const levinthalLog10TimeS = Math.min(115, 0.72 * protein.residues - 12);
  const actualLog10TimeS = Math.log10(Math.max(1e-7, foldingTimeQuantumMs / 1000));
  const levinthalCompressionLog10 = Math.max(
    12,
    levinthalLog10TimeS - actualLog10TimeS
  );

  // Quantum non-equilibrium entropy production σ_Q (Jarzynski/Crooks dissipation during collapse)
  const quantumEntropyProduction =
    (Math.abs(deltaGQuantum) / kT) *
    (0.18 + 0.42 * env.bathDecoherenceGamma + 0.35 * crowdingFraction) *
    (env.coTranslational ? 0.74 : 1.0);

  // 4. Pathway Flux Partitioning (Native vs. Kinetic Trap vs. Metamorphic Switch vs. Unfolded)
  const trapBarrier = Math.max(
    0.8,
    (protein.baselineBarrier + 1.8 - protein.trapDepth * 0.65) *
      (1 / coTransRescue) -
      1.65 * crowdingFraction -
      0.75 * dielectricTrapBoost -
      0.85 * scrambledDisulfidePenalty
  );

  const trapWellDepth =
    -protein.trapDepth +
    crowdingTrapStabilization -
    dielectricTrapBoost * 1.15 -
    scrambledDisulfidePenalty * 1.3 +
    0.45 * ureaShift +
    (env.coTranslational ? 3.2 : 0);

  // Metamorphic alternate fold stability (especially active for RfaH under low dielectric / pH shift)
  const metamorphicDeltaG =
    deltaGQuantum +
    protein.metamorphicGap -
    3.6 * dielectricDelta -
    0.9 * Math.abs(env.pH - 7.2) -
    1.1 * crowdingFraction;

  // Kinetic + thermodynamic Boltzmann-Kramers weights
  const wUnfolded = Math.exp(0); // Reference 0 kcal/mol
  const wNative =
    Math.exp(-Math.min(18, Math.max(-18, deltaGQuantum / (kT * 2.1)))) *
    Math.exp(-barrierQuantum / (kT * 3.2)) *
    (env.coTranslational ? 2.4 : 1.0);

  const trapActivationAdvantage = Math.max(
    -8,
    Math.min(10, (barrierQuantum - trapBarrier) / (kT * 2.0))
  );
  const wTrap =
    Math.exp(-Math.min(14, Math.max(-14, trapWellDepth / (kT * 2.4)))) *
    Math.exp(trapActivationAdvantage) *
    (crowdingFraction > 0.15 || scrambledDisulfidePenalty > 0.5 || !protein.anfinsenReversible
      ? 0.45 + 1.45 * crowdingFraction + 0.5 * scrambledDisulfidePenalty
      : 0.08) *
    (env.coTranslational ? 0.16 : 1.0);

  const wMetamorphic =
    protein.id === "rfah"
      ? Math.exp(-Math.min(16, Math.max(-16, metamorphicDeltaG / (kT * 1.8)))) *
        (0.35 + 1.8 * dielectricDelta)
      : Math.exp(-Math.min(16, Math.max(-16, (metamorphicDeltaG + 2.5) / (kT * 2.2)))) *
        0.04;

  const wTotal = wUnfolded + wNative + wTrap + wMetamorphic;
  const nativePct = (wNative / wTotal) * 100;
  const kineticTrapPct = (wTrap / wTotal) * 100;
  const metamorphicPct = (wMetamorphic / wTotal) * 100;
  const unfoldedPct = (wUnfolded / wTotal) * 100;

  // Determine dominant regime
  const regimes: Array<{
    key: "native" | "trap" | "metamorphic" | "unfolded";
    pct: number;
    label: string;
  }> = [
    { key: "native", pct: nativePct, label: "Native Cooperative Funnel" },
    { key: "trap", pct: kineticTrapPct, label: "Off-Pathway Kinetic Trap" },
    { key: "metamorphic", pct: metamorphicPct, label: "Metamorphic Fold-Switch" },
    { key: "unfolded", pct: unfoldedPct, label: "Denatured Random Coil" },
  ];
  regimes.sort((a, b) => b.pct - a.pct);
  const dominant = regimes[0];

  // 5. Generate 101-point Free-Energy Landscape curves across Q in [0, 1]
  const points: LandscapePoint[] = [];
  const idealDeltaG = protein.baselineDeltaG;
  const idealBarrier = protein.baselineBarrier;

  for (let i = 0; i <= 100; i++) {
    const q = i / 100;
    const smoothDrop = Math.pow(q, 1.85);
    // Double-well barrier centered near Q = 0.46
    const barrierBell = Math.exp(-Math.pow((q - 0.46) / 0.17, 2));
    // Intermediate / kinetic trap shoulder around Q = 0.28 - 0.62
    const trapDip = Math.exp(-Math.pow((q - 0.34) / 0.11, 2));
    const metaDip = Math.exp(-Math.pow((q - 0.72) / 0.12, 2));

    const gAnfinsenIdeal =
      idealDeltaG * smoothDrop + idealBarrier * barrierBell - 0.45 * trapDip;

    const ruggednessAmp =
      (0.35 + 1.1 * crowdingFraction + 0.55 * dielectricDelta) *
      (env.coTranslational ? 0.35 : 1.0);
    const microRipple = ruggednessAmp * 0.45 * Math.sin(q * Math.PI * 9) * q * (1 - q);

    const gClassical =
      deltaGClassical * smoothDrop +
      barrierClassical * barrierBell +
      microRipple -
      (kineticTrapPct > 20 ? 1.8 * (kineticTrapPct / 100) * trapDip : 0.3 * trapDip);

    const gQuantum =
      deltaGQuantum * smoothDrop +
      barrierQuantum * barrierBell +
      microRipple * (env.quantumCorrectionsEnabled ? 0.72 : 1.0) -
      (kineticTrapPct > 20 ? 1.65 * (kineticTrapPct / 100) * trapDip : 0.3 * trapDip) -
      (protein.id === "rfah" && metamorphicPct > 20
        ? 2.2 * (metamorphicPct / 100) * metaDip
        : 0);

    const gTrapBranch =
      gQuantum +
      1.2 -
      Math.max(0.8, 3.6 * (kineticTrapPct / 100) + 1.4 * crowdingFraction) * trapDip -
      (scrambledDisulfidePenalty > 0 ? 1.4 * trapDip : 0);

    points.push({
      q,
      gClassical: Number(gClassical.toFixed(3)),
      gQuantum: Number(gQuantum.toFixed(3)),
      gAnfinsenIdeal: Number(gAnfinsenIdeal.toFixed(3)),
      gTrapBranch: Number(gTrapBranch.toFixed(3)),
    });
  }

  // 6. Anfinsen Dialysis Recovery Test
  // What happens if we dialyze away urea/pH extremes back to physiological dilute buffer?
  const irreversibleArrest =
    scrambledDisulfidePenalty > 1.2 ||
    (kineticTrapPct > 55 && !protein.anfinsenReversible && env.crowdingGL > 200);
  const recoversOnDialysis = !irreversibleArrest;
  const recoveredNativePct = recoversOnDialysis
    ? protein.anfinsenReversible
      ? 96.4
      : 78.2
    : Math.max(18, 52 - scrambledDisulfidePenalty * 10 - crowdingFraction * 18);
  const trappedResidualPct = 100 - recoveredNativePct;

  const recoveryExplanation = recoversOnDialysis
    ? `Removing external denaturants (dialysis to 0 M urea, 298 K, pH 7.2) collapses off-pathway barriers below thermal escape energy, allowing ${protein.shortName} to follow its sequence-encoded Anfinsen funnel back to ${recoveredNativePct.toFixed(1)}% native structure.`
    : scrambledDisulfidePenalty > 1.2
      ? `Premature oxidation in urea or crowded buffer locked non-native disulfide bridges in ${protein.shortName}. Simple dialysis leaves ${trappedResidualPct.toFixed(1)}% kinetically arrested unless a redox reshuffling catalyst (protein disulfide isomerase or trace β-ME) re-opens the barrier.`
      : `High macromolecular crowding trapped high-contact-order ${protein.shortName} in an off-pathway molten globule / oligomer basin. Even though the native fold remains thermodynamically lowest, kinetic escape time exceeds experimental dialysis windows without GroEL/co-translational guidance.`;

  // 7. Mechanistic Diagnosis
  let mechanisticDiagnosis = "";
  if (dominant.key === "unfolded") {
    mechanisticDiagnosis = `External chemical/thermal stress (ΔG_eff = ${deltaGQuantum >= 0 ? "+" : ""}${deltaGQuantum.toFixed(2)} kcal/mol) flattens or inverts the native funnel. Chain conformational entropy overwhelms hydrophobic core burial, holding ${unfoldedPct.toFixed(0)}% of molecules as a disordered coil.`;
  } else if (dominant.key === "trap") {
    mechanisticDiagnosis = `Despite a favorable sequence-encoded native minimum, environmental crowding (${env.crowdingGL} g/L), elevated viscosity (${effectiveViscosityRatio.toFixed(1)}×), and rugged intermediate barriers divert ${kineticTrapPct.toFixed(0)}% of folding flux into off-pathway kinetic traps.`;
  } else if (dominant.key === "metamorphic") {
    mechanisticDiagnosis = `Environmental dielectric shift (ε = ${env.solventDielectric}) and electrostatics invert the marginal free-energy gap of ${protein.shortName}, routing ${metamorphicPct.toFixed(0)}% of the ensemble into its alternate metamorphic fold—proving sequence encodes a conditional landscape, not a single static crystal.`;
  } else {
    mechanisticDiagnosis = `Sequence-encoded local bias and cooperative hydrophobic collapse compress Levinthal's search by ~10^${levinthalCompressionLog10.toFixed(0)}. ${
      env.quantumCorrectionsEnabled
        ? `Quantum H-bond tunneling (κ_Q = ${tunnelingFactorKappa.toFixed(2)}×) and ZPE (ΔF_ZPE = ${deltaFZpe.toFixed(2)} kcal/mol) lower the transition barrier to ${barrierQuantum.toFixed(2)} kcal/mol.`
        : `Classical Kramers dynamics govern folding across a ${barrierClassical.toFixed(2)} kcal/mol barrier.`
    }`;
  }

  return {
    points,
    deltaGClassical,
    deltaGQuantum,
    deltaFZpe,
    barrierClassical,
    barrierQuantum,
    tunnelingFactorKappa,
    effectiveViscosityRatio,
    foldingTimeClassicalMs,
    foldingTimeQuantumMs,
    levinthalCompressionLog10,
    quantumEntropyProduction,
    pathwayFlux: {
      nativePct,
      kineticTrapPct,
      metamorphicPct,
      unfoldedPct,
    },
    dominantRegime: dominant.key,
    dominantLabel: dominant.label,
    mechanisticDiagnosis,
    anfinsenRecovery: {
      recoversOnDialysis,
      recoveredNativePct,
      trappedResidualPct,
      explanation: recoveryExplanation,
    },
  };
}

export function formatFoldingTime(ms: number): string {
  if (ms < 0.001) return `${(ms * 1e6).toFixed(1)} ns`;
  if (ms < 1) return `${(ms * 1000).toFixed(1)} μs`;
  if (ms < 1000) return `${ms.toFixed(2)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)} s`;
  if (ms < 3600000) return `${(ms / 60000).toFixed(1)} min`;
  return `${(ms / 3600000).toFixed(1)} hr`;
}
