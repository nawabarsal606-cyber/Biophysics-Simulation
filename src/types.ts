export type WorkspaceView =
  | "research"
  | "simulator"
  | "trajectory"
  | "physics"
  | "blueprint";

export type ResearchPhase =
  | "idle"
  | "planning"
  | "plan_ready"
  | "refining"
  | "researching"
  | "completed"
  | "error";

export interface ActivityStep {
  id: string;
  kind: "thought" | "search" | "url" | "code";
  label: string;
  detail: string;
}

export interface GeneratedVisual {
  data: string;
  mimeType: string;
}

export interface FollowUpItem {
  id: string;
  question: string;
  answer: string;
  interactionId: string;
  timestamp: string;
}

export interface ResearchSession {
  id: string;
  title: string;
  prompt: string;
  activeInteractionId: string | null;
  completedReportInteractionId: string | null;
  phase: ResearchPhase;
  planMarkdown: string;
  reportMarkdown: string;
  images: GeneratedVisual[];
  activitySteps: ActivityStep[];
  followUps: FollowUpItem[];
  error: string | null;
  errorHint: string | null;
  startedAt: number | null;
  updatedAt: number;
}

export type ProteinArchetypeId = "rnase_a" | "rfah" | "tim_barrel" | "villin_hp35";

export interface ProteinArchetype {
  id: ProteinArchetypeId;
  name: string;
  shortName: string;
  residues: number;
  classification: string;
  anfinsenReversible: boolean;
  baselineDeltaG: number; // kcal/mol at 298K, pH 7, 0M urea
  baselineBarrier: number; // kcal/mol native transition barrier
  trapDepth: number; // kcal/mol intrinsic kinetic trap tendency
  metamorphicGap: number; // kcal/mol gap to alternate fold (lower = easier switch)
  disulfidePairs: Array<[number, number]>;
  isoelectricPoint: number;
  heatCapacityDeltaCp: number; // kcal/(mol·K) hydrophobic burial heat capacity
  ureaMValue: number; // kcal/(mol·M) Tanford-Bolen m-value
  quantumHBondCount: number;
  summary: string;
}

export interface QcBioEnvState {
  archetypeId: ProteinArchetypeId;
  // Classical biophysical chemistry parameters
  temperatureK: number; // 275 - 365 K
  ureaMolar: number; // 0 - 8 M
  pH: number; // 2.0 - 11.0
  ionicStrengthMm: number; // 0 - 500 mM
  crowdingGL: number; // 0 - 350 g/L (cellular cytosol ~200-300 g/L)
  redoxOxidizing: number; // 0 (reducing / beta-ME) to 1 (oxidizing / air)
  coTranslational: boolean; // Ribosomal vectorial N->C emergence
  // Quantum thermodynamics parameters
  quantumCorrectionsEnabled: boolean;
  bathDecoherenceGamma: number; // 0.1 (low friction/coherent) to 2.0 (overdamped)
  solventDielectric: number; // 20 (membrane/crowded) to 80 (bulk water)
  deuteriumIsotope: boolean; // H2O vs D2O kinetic isotope probe (suppresses proton tunneling)
}

export interface LandscapePoint {
  q: number; // Native contact fraction 0..1
  gClassical: number; // kcal/mol
  gQuantum: number; // kcal/mol
  gAnfinsenIdeal: number; // Reference dilute physiological curve
  gTrapBranch: number; // Competing off-pathway ruggedness envelope
}

export interface QcBioSimulationResult {
  points: LandscapePoint[];
  deltaGClassical: number; // kcal/mol
  deltaGQuantum: number; // kcal/mol
  deltaFZpe: number; // kcal/mol zero-point vibrational contribution
  barrierClassical: number; // kcal/mol
  barrierQuantum: number; // kcal/mol
  tunnelingFactorKappa: number; // WKB / RPMD transmission factor (>= 1.0)
  effectiveViscosityRatio: number; // eta_eff / eta_0
  foldingTimeClassicalMs: number;
  foldingTimeQuantumMs: number;
  levinthalCompressionLog10: number; // orders of magnitude faster than 10^100 blind search
  quantumEntropyProduction: number; // k_B units (non-equilibrium Jarzynski/Crooks dissipation)
  pathwayFlux: {
    nativePct: number;
    kineticTrapPct: number;
    metamorphicPct: number;
    unfoldedPct: number;
  };
  dominantRegime: "native" | "trap" | "metamorphic" | "unfolded";
  dominantLabel: string;
  mechanisticDiagnosis: string;
  anfinsenRecovery: {
    recoversOnDialysis: boolean;
    recoveredNativePct: number;
    trappedResidualPct: number;
    explanation: string;
  };
}

export type PhysicsDomainId =
  | "quantum_thermo"
  | "classical_thermo"
  | "relativistic"
  | "electrodynamics"
  | "biophysical_chem"
  | "mathematics";

export interface PhysicsGapItem {
  id: PhysicsDomainId;
  domain: string;
  scale: string;
  timescale: string;
  headline: string;
  currentAssumption: string;
  whatIsMissed: string;
  empiricalMilestones: string[];
  governingEquation: string;
  equationNotes: string;
  linkedBlueprintModuleIds: string[];
}

export type BlueprintLayerId =
  | "quantum_kernel"
  | "electrodynamics_solvent"
  | "classical_biochem"
  | "generative_ml"
  | "kinetics_cellular"
  | "topology_validation";

export interface BlueprintModule {
  id: string;
  layerId: BlueprintLayerId;
  name: string;
  shortRole: string;
  description: string;
  couplingInterface: string;
  recommendedDefault: boolean;
  computeCost: number; // 1-10
  scores: {
    thermodynamics: number;
    kinetics: number;
    environment: number;
    quantumFidelity: number;
    scalability: number;
  };
}
