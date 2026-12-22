import type {
  BlueprintLayerId,
  BlueprintModule,
  PhysicsGapItem,
} from "../types";

export interface ResearchPreset {
  id: string;
  label: string;
  subtitle: string;
  prompt: string;
}

export const RESEARCH_PRESETS: ResearchPreset[] = [
  {
    id: "full_unified",
    label: "Complete Dual-Question & Q-CBio Architecture Brief",
    subtitle: "Levinthal/Anfinsen environmental variance + 2016–2026 multi-physics review + hybrid software/ML spec",
    prompt: `Conduct a rigorous, citation-backed STEM literature review (2016–2026) and architectural synthesis addressing two core questions in protein folding:

1. Levinthal's Paradox, Anfinsen's Reversibility, and Environmental Variance:
- Explain whether sequence-encoded folding information (both folding speed and native catalytic coordinates) is invariant across environments or conditionally modulated by external physicochemical factors (pH, temperature, ionic strength, macromolecular crowding, redox state, co-translational ribosomal forces, chaperones, and hydration shell dipoles).
- Reconcile why Anfinsen's Ribonuclease A regained native activity upon removing 8M urea and beta-mercaptoethanol even though folding pathways are environmentally sensitive (distinguishing thermodynamic global-minimum accessibility in dilute buffer vs. kinetic partitioning, disulfide scrambling, metamorphic/fold-switching proteins like RfaH/KaiB, and chaperonin-dependent topologies).
- Detail why modern deep learning (AlphaFold2/3, ESMFold, Boltz, BioEmu) has still not fully solved the physical mechanism of folding speed and dynamic pathway selection.

2. Cross-Disciplinary Physics & Mathematics Gaps (2016–2026) and Hybrid Software / AI-ML Architecture:
- Review landmark 2016–2026 papers across quantum thermodynamics (nuclear quantum effects, H-bond proton tunneling, open quantum baths, Jarzynski/Crooks fluctuation theorems), classical & non-equilibrium thermodynamics (rough funnel landscapes, cold/heat denaturation ΔCp, Kramers internal friction), relativistic mechanics (spin-orbit & scalar relativistic effects in metalloprotein active sites and heavy-atom coordination), electrodynamics (polarizable water dipoles, local dielectric heterogeneity, terahertz hydration coupling), biophysical chemistry (co-translational vectorial folding, fold-switching, liquid-liquid phase separation), and mathematics (optimal transport, SE(3) equivariant flow matching, persistent homology, Markov State Models).
- Propose a concrete, modular software simulation and AI-ML architecture integrating quantum thermodynamics with classical biophysical chemistry that explicitly models how external environmental variance alters folding pathways despite Anfinsen's hypothesis.`,
  },
  {
    id: "anfinsen_levinthal",
    label: "Focus: Levinthal Paradox & Anfinsen vs. Environment",
    subtitle: "Why dilute RNase A refolds while cellular & metamorphic proteins reroute",
    prompt: `Perform a deep scientific literature review (2016–2026) on Levinthal's paradox and Anfinsen's thermodynamic hypothesis:
1. Is the sequence-encoded instruction to fold rapidly into a catalytically active structure constant across environments, or strictly conditional on solvent, crowding, pH, redox potential, and ribosomal synthesis?
2. Why did Anfinsen's Ribonuclease A recover native structure after removing urea and beta-mercaptoethanol despite this environmental sensitivity, and where does Anfinsen's reversibility break down (e.g., fold-switching/metamorphic proteins like RfaH and KaiB, kinetic traps, serpins, prions, and high-contact-order TIM barrels)?
3. What experimental breakthroughs from 2016–2026 (single-molecule optical tweezers, cryo-EM folding intermediates, hydrogen-deuterium exchange MS, co-translational ribosome profiling) reveal about the missing physical mechanism of folding speed?`,
  },
  {
    id: "qcbio_architecture",
    label: "Focus: Multi-Physics Gaps & Quantum-Classical ML Engine",
    subtitle: "Quantum thermodynamics + biophysical chemistry + equivariant generative ML",
    prompt: `Synthesize 2016–2026 computational biophysics, quantum thermodynamics, and AI-for-science literature to design the architecture of a next-generation protein folding simulation and AI/ML model:
1. Identify what static structure predictors (AlphaFold2/3) and fixed-charge classical force fields miss across quantum thermodynamics (zero-point energy, proton tunneling, bath decoherence), classical/non-equilibrium thermodynamics, relativistic metalloprotein effects, polarizable electrodynamics/hydration shells, biophysical chemistry, and topological mathematics.
2. Architect a concrete software simulation module integrating quantum thermodynamics and classical biophysical chemistry that accounts for environmental variance (T, pH, denaturants, crowding, dielectric, redox, co-translational forces) and predicts pathway branching and folding speed—not just static coordinates. Include data structures, QM/MM coupling cadence, neural surrogate components (e.g., BioEmu/Boltzmann Generators/SE(3) flow matching), and validation benchmarks.`,
  },
];

export const BASELINE_SYNTHESIS_SECTIONS = [
  {
    id: "env_invariance",
    number: "01",
    title: "Is Sequence-Encoded Folding Information Constant Across Environments?",
    summary:
      "No—the amino acid sequence does not encode a single static Cartesian blueprint. It encodes a conditional free-energy operator G(r | seq, E) whose minima and kinetic barriers depend directly on the surrounding physicochemical environment E.",
    bullets: [
      "Sequence sets the chemical potential rules (hydrophobic core burial, backbone dihedral propensities, salt-bridge pKa values, H-bond geometry), while solvent dielectric, pH, ionic strength, temperature, osmolytes, and crowding determine which basin becomes lowest in free energy.",
      "Fold-switching (metamorphic) proteins such as RfaH, KaiB, and lymphotactin prove that the exact same sequence folds into completely different secondary/tertiary structures when environmental cues or binding partners shift the marginal free-energy balance by just 1–3 kcal/mol.",
      "Even when the global thermodynamic minimum stays unchanged, external factors alter internal friction, solvent viscosity, and intermediate barrier heights—rerouting kinetic flux into molten globules or aggregates.",
    ],
  },
  {
    id: "anfinsen_reconciliation",
    number: "02",
    title: "Why Did Anfinsen's RNase A Regain Native Structure After Removing Denaturants?",
    summary:
      "Anfinsen's classic 1961–1973 result worked because RNase A is a small (124 aa), low-aggregation-propensity enzyme placed into a carefully chosen dilute, physiological buffer where off-pathway kinetic traps were shallower than thermal escape energy (kBT).",
    bullets: [
      "Dialyzing away 8 M urea and β-mercaptoethanol restored E → E_dilute (298 K, pH ~7–8, zero crowding, gentle air oxidation). Crucially, Anfinsen himself showed that oxidizing RNase A first in 8 M urea scrambled its four disulfide bridges into ~1% active kinetic traps—requiring trace thiol reshuffling to escape.",
      "In living cells (~250–350 g/L macromolecular crowding), bulk refolding fails for many larger high-contact-order proteins; cells rely on co-translational N→C vectorial folding off the ribosome and ATP-driven chaperones (GroEL/ES, Hsp70) to reshape kinetic pathways.",
      "Therefore, Anfinsen's dogma holds as a limiting thermodynamic theorem for reversible small domains in dilute ideal buffers, not as a universal kinetic guarantee across arbitrary cellular environments.",
    ],
  },
  {
    id: "why_unsolved",
    number: "03",
    title: "Why Haven't Researchers Completely Solved Folding Speed & Conformation Yet?",
    summary:
      "AlphaFold2/3 solved the static, evolutionary-MSA-guided endpoint problem for crystalline folds—not the physical forward-folding equation governing speed, pathways, and environmental plasticity.",
    bullets: [
      "Evolutionary Pattern Recognition vs. First-Principles Physics: AlphaFold learns co-evolutionary distance constraints from MSAs and PDB crystal templates; it struggles on orphan sequences, single-point destabilizing mutations, intrinsically disordered ensembles, and alternate metamorphic states.",
      "The 10-Order-of-Magnitude Timescale Chasm: Covalent bond vibrations and proton transfers occur at femtoseconds (10⁻¹⁵ s), while complex folding and kinetic trap escape take milliseconds to seconds (10⁻³–10⁰ s)—far beyond routine all-atom quantum or polarizable MD.",
      "Unmodeled Solvent & Non-Equilibrium Coupling: Fixed-charge classical force fields ignore electronic polarizability, nuclear quantum effects in H-bond networks, dynamic hydration shell restructuring, and non-equilibrium Jarzynski/Crooks dissipation during co-translational synthesis.",
    ],
  },
];

export const PHYSICS_GAPS: PhysicsGapItem[] = [
  {
    id: "quantum_thermo",
    domain: "Quantum Thermodynamics",
    scale: "0.1–2.0 Å · Proton & H-Bond Subspaces",
    timescale: "10⁻¹⁵ – 10⁻¹² s",
    headline: "Nuclear Quantum Effects, H-Bond Tunneling & Open-Bath Decoherence",
    currentAssumption:
      "Classical molecular dynamics treats hydrogen nuclei as point masses obeying Newton's equations with fixed harmonic bonds and purely thermal Arrhenius barrier crossing.",
    whatIsMissed:
      "Protons in short, strong backbone/catalytic hydrogen bonds have thermal de Broglie wavelengths (~1 Å) comparable to bond lengths. Zero-point vibrational energy (ΔF_ZPE) and shallow-barrier tunneling (κ_Q) modulate H-bond cooperativity and proton-relay nucleation, while open quantum bath decoherence (Caldeira-Leggett / Lindblad coupling to solvent modes) controls transition-state friction and quantum entropy production.",
    empiricalMilestones: [
      "2018–2024: Path-integral MD (RPMD) & neutron crystallography reveal substantial nuclear quantum delocalization in low-barrier H-bonds and enzyme active sites (Markland, Ceriotti et al.).",
      "2020–2025: Quantum fluctuation theorems (Jarzynski/Crooks extensions to open quantum systems) quantify work dissipation in nanoscale molecular machines.",
      "2022–2026: Kinetic isotope effect (H₂O vs D₂O) folding experiments confirm subtle solvent-coupled nuclear quantum shifts in α-helix nucleation and β-hairpin closing rates.",
    ],
    governingEquation:
      "k_Q = κ_Q(T, γ_decoh) · (ω_w ω_b / 2π η_eff) · exp[-(ΔG‡_cl + ΔF_ZPE) / k_B T]",
    equationNotes:
      "Quantum-corrected Kramers rate coupling WKB/RPMD tunneling transmission κ_Q and zero-point free energy ΔF_ZPE to solvent bath decoherence γ_decoh.",
    linkedBlueprintModuleIds: ["qm_rpmd_core", "lindblad_bath"],
  },
  {
    id: "classical_thermo",
    domain: "Classical & Non-Equilibrium Thermodynamics",
    scale: "1–10 nm · Chain Ensemble",
    timescale: "10⁻⁶ – 10¹ s",
    headline: "Rough Energy Funnels, ΔCp Cold Denaturation & Kinetic Partitioning",
    currentAssumption:
      "Single-structure predictors assume a smooth, uniquely accessible global minimum (static crystal state) independent of synthesis history or non-equilibrium dissipation.",
    whatIsMissed:
      "Folding is a finite-time non-equilibrium process across a rugged funnel where hydrophobic heat capacity (ΔCp > 0) produces both heat and cold denaturation, while internal chain friction and off-pathway barrier ratios partition flux kinetically between native folds, molten globules, and aggregates (kinetic vs. thermodynamic control).",
    empiricalMilestones: [
      "2016–2023: Single-molecule optical tweezers directly resolve transition-path times (t_TP) and internal friction scaling across rough barriers (Woodside, Eaton, Chung).",
      "2024–2026: Microsoft Research BioEmu demonstrates generative sampling of equilibrium structural ensembles and ~1 kcal/mol ΔΔG free-energy accuracy 100,000× faster than MD.",
      "2019–2025: Non-equilibrium stochastic thermodynamics maps entropy production along chaperone-driven ATP folding cycles (Hsp70/GroEL).",
    ],
    governingEquation:
      "ΔG(T) = ΔH_0 - TΔS_0 + ΔC_p [(T - T_0) - T ln(T / T_0)] + m·[Denat] + ΔG_crowd",
    equationNotes:
      "Extended Gibbs-Helmholtz equation incorporating hydrophobic ΔCp curvature, Tanford-Bolen denaturant transfer, and scaled-particle crowding.",
    linkedBlueprintModuleIds: ["kramers_sde", "bioemu_flow"],
  },
  {
    id: "relativistic",
    domain: "Relativistic Mechanics & Heavy-Atom Quantum Chemistry",
    scale: "0.05–0.5 Å · Metalloprotein Cores",
    timescale: "10⁻¹⁶ – 10⁻¹³ s",
    headline: "Scalar Relativistic & Spin-Orbit Coupling in Catalytic Metal Centers",
    currentAssumption:
      "Standard protein force fields and neural structure predictors treat metal cofactors (Fe, Zn, Cu, Mo, Se-Cys) as static classical point charges or ignore spin-state crossings altogether.",
    whatIsMissed:
      "Over 30–40% of enzymes are metalloproteins where cofactor coordination dictates tertiary fold stability and catalytic geometry. Relativistic orbital contraction (s/p contraction, d/f expansion) and spin-orbit coupling govern ligand-field splitting, redox potentials, and spin-crossover energetics in heme, Fe-S clusters, copper oxidases, and selenoproteins.",
    empiricalMilestones: [
      "2019–2025: Relativistic DFT & multireference CASPT2 studies show spin-state energy gaps in Fe/Cu active sites shift local coordination geometry by >5–10 kcal/mol.",
      "2024–2026: AlphaFold3 / RoseTTAFold All-Atom add ligand/ion placement, yet still lack explicit electronic spin-state and redox-coupled conformational energetics.",
    ],
    governingEquation:
      "Ĥ_rel = Ĥ_NR + Ĥ_MV + Ĥ_Darwin + ξ(r) L̂·Ŝ  (Dirac-Breit / ZORA Hamiltonian)",
    equationNotes:
      "Scalar relativistic (mass-velocity + Darwin) and spin-orbit (L·S) terms required for accurate metal-ligand coordination folding potentials.",
    linkedBlueprintModuleIds: ["rel_metal_mlip", "qm_rpmd_core"],
  },
  {
    id: "electrodynamics",
    domain: "Electrodynamics & Hydration Shell Physics",
    scale: "2–30 Å · Collective Water Dipoles",
    timescale: "10⁻¹³ – 10⁻⁹ s",
    headline: "Many-Body Polarizability, Local Dielectric Variance & THz Hydration Modes",
    currentAssumption:
      "Classical fixed-charge water models (TIP3P/SPC) and vacuum/implicit-solvent AI predictors ignore electronic polarization, dynamic dipole correlation, and strong local dielectric drops inside hydrophobic pockets.",
    whatIsMissed:
      "Protein folding is fundamentally a water-driven electrodynamic phenomenon: water dielectric drops from ε ≈ 78 in bulk to ε ≈ 4–20 inside folding cores and crowded cytosols. Many-body induction, charge transfer across H-bond chains, and collective terahertz (THz) hydration shell vibrations actively lower transition-state barriers and steer hydrophobic dewetting.",
    empiricalMilestones: [
      "2017–2025: Terahertz spectroscopy (Havenith et al.) maps long-range collective hydration dynamics extending 10–15 Å from folding surfaces.",
      "2020–2026: Polarizable force fields (AMOEBA+, MB-pol) and machine-learned interatomic potentials (MACE/NequIP) prove fixed-charge MD systematically misestimates folding enthalpies and pKa shifts.",
    ],
    governingEquation:
      "U_pol = -½ Σ_i μ_i^ind · E_i^0 + U_disp(C_6, C_8) + ∫ (ε(r) |E(r)|² / 8π) d³r",
    equationNotes:
      "Self-consistent induced dipole polarizability and spatially heterogeneous dielectric field energy governing hydrophobic dewetting and salt-bridge strength.",
    linkedBlueprintModuleIds: ["polarizable_hydration", "constant_ph_solver"],
  },
  {
    id: "biophysical_chem",
    domain: "Biophysical Chemistry & Cellular Kinetics",
    scale: "2–50 nm · Ribosome & Cytosol",
    timescale: "10⁻⁴ – 10² s",
    headline: "Co-Translational Vectorial Folding, Fold-Switching & Redox Scrambling",
    currentAssumption:
      "In-silico folding starts from a fully synthesized, isolated chain at infinite dilution with fixed protonation states and pre-known disulfide pairings.",
    whatIsMissed:
      "In vivo, nascent chains emerge vectorially (N→C at ~5–20 aa/s) through the negatively charged ribosomal exit tunnel (~100 Å), folding sequentially while shielded from non-local C-terminal traps. Simultaneously, dynamic cysteine redox chemistry, proline cis-trans isomerization, macromolecular crowding (~300 g/L), and ATP chaperones actively select pathways inaccessible in bulk refolding.",
    empiricalMilestones: [
      "2018–2025: Cryo-EM & force-profile assays capture nascent domains folding inside the ribosomal vestibule and exerting mechanical pulling forces (Christodoulou, von Heijne).",
      "2020–2026: Genome-wide surveys (Porter et al.) reveal fold-switching proteins are far more widespread than assumed, exposing blind spots in single-fold MSA predictors.",
    ],
    governingEquation:
      "dP_i/dt = Σ_j [k_ji(E(t), L(t)) P_j - k_ij(E(t), L(t)) P_i],   L(t) = v_rib · t",
    equationNotes:
      "Time-inhomogeneous master equation where accessible chain length L(t) grows at ribosome translation rate v_rib under time-varying environmental cues E(t).",
    linkedBlueprintModuleIds: ["cotrans_ribosome", "constant_ph_solver"],
  },
  {
    id: "mathematics",
    domain: "Mathematics, Geometry & Topological Flow",
    scale: "Manifold SE(3)^N · High-Dim Phase Space",
    timescale: "Multi-Scale Renormalization",
    headline: "Non-Equilibrium Optimal Transport, SE(3) Flow Matching & Knot Topology",
    currentAssumption:
      "Standard neural loss functions (FAPE / RMSD) optimize static 3D coordinate alignment without conserving symplectic/Fokker-Planck probability flux, reaction-coordinate committors, or topological entanglement.",
    whatIsMissed:
      "Folding trajectories live on a curved, sterically constrained SE(3)^N manifold with strict topological invariants (disulfide/slipknot entanglement, persistent homology of hydrophobic voids). Predicting folding *speed* requires learning the committor function q(x) and Schrödinger Bridge / stochastic optimal transport drifts matching exact Fokker-Planck transition densities across scales.",
    empiricalMilestones: [
      "2022–2026: SE(3)-equivariant diffusion, Riemannian Flow Matching, and Boltzmann Generators enable direct thermodynamic reweighting of generated conformations (Noé, Tong, Campbell).",
      "2021–2025: Neural variational committor solvers & deep Markov State Models (VAMPnets) extract slow folding reaction coordinates directly from short trajectories.",
    ],
    governingEquation:
      "∂ρ/∂t = -∇·(ρ v_θ(x, E)) + ∇·(D(x, E) ∇ρ),   L_comm = E[|∇q_θ(x)|²_D]",
    equationNotes:
      "Environment-conditioned Fokker-Planck / Schrödinger Bridge flow paired with variational committor minimization for exact transition-path rates.",
    linkedBlueprintModuleIds: ["bioemu_flow", "topology_committor"],
  },
];

export const BLUEPRINT_LAYERS: Array<{
  id: BlueprintLayerId;
  number: string;
  title: string;
  role: string;
}> = [
  {
    id: "quantum_kernel",
    number: "Layer 01",
    title: "Quantum Thermodynamics & Relativistic Core",
    role: "Sub-atomic H-bond tunneling, ZPE, spin-state active sites, and open quantum bath friction",
  },
  {
    id: "electrodynamics_solvent",
    number: "Layer 02",
    title: "Polarizable Electrodynamics & Hydration Field",
    role: "Many-body induced dipoles, heterogeneous ε(r), and dynamic pKa protonation",
  },
  {
    id: "classical_biochem",
    number: "Layer 03",
    title: "Classical Biophysical Chemistry & Crowding",
    role: "Hydrophobic ΔCp solvation, osmolytes/urea transfer, and excluded-volume cytosol operators",
  },
  {
    id: "generative_ml",
    number: "Layer 04",
    title: "Equivariant Generative ML & Surrogate Potentials",
    role: "Conditioned SE(3) flow matching, Boltzmann reweighting, and neural force surrogates",
  },
  {
    id: "kinetics_cellular",
    number: "Layer 05",
    title: "Non-Equilibrium Kinetics & Co-Translational Engine",
    role: "Ribosomal vectorial emergence, Kramers-Langevin SDE trajectories, and pathway partitioning",
  },
  {
    id: "topology_validation",
    number: "Layer 06",
    title: "Topological Invariants & Empirical Observables",
    role: "Variational committors, persistent homology, HDX-MS & single-molecule tweezers calibration",
  },
];

export const BLUEPRINT_MODULES: BlueprintModule[] = [
  {
    id: "qm_rpmd_core",
    layerId: "quantum_kernel",
    name: "Ring-Polymer Quantum H-Bond Surrogate (ML-RPMD)",
    shortRole: "Nuclear quantum ZPE & proton tunneling",
    description:
      "Machine-learned equivariant centroid potential trained on Ring-Polymer MD (RPMD) of peptide H-bond clusters, injecting ΔF_ZPE and WKB tunneling transmission κ_Q into backbone nucleation without 32-bead simulation cost.",
    couplingInterface: "Exports ΔF_ZPE(r, T) & κ_Q(r, T) correction tensors to Layer 04/05 every 2 fs equivalent step.",
    recommendedDefault: true,
    computeCost: 6,
    scores: { thermodynamics: 22, kinetics: 18, environment: 12, quantumFidelity: 36, scalability: 14 },
  },
  {
    id: "lindblad_bath",
    layerId: "quantum_kernel",
    name: "Caldeira-Leggett / Lindblad Open Quantum Bath",
    shortRole: "Solvent-coupled quantum decoherence & dissipation",
    description:
      "Models non-Markovian spectral density J(ω) between peptide amide vibrational modes and surrounding water/crowder baths, governing decoherence rate γ_decoh and Jarzynski/Crooks quantum entropy production.",
    couplingInterface: "Receives local dielectric ε(r) & crowding Φ from Layer 02/03; feeds effective quantum friction η_Q into Layer 05.",
    recommendedDefault: true,
    computeCost: 5,
    scores: { thermodynamics: 16, kinetics: 20, environment: 18, quantumFidelity: 28, scalability: 16 },
  },
  {
    id: "rel_metal_mlip",
    layerId: "quantum_kernel",
    name: "Relativistic ZORA-DFT Active-Site MLIP",
    shortRole: "Spin-orbit & metal-ligand coordination energetics",
    description:
      "Localized QM/MM equivariant interatomic potential distilled from relativistic ZORA-DFT / CASPT2 for Zn²⁺, Fe-S, heme, and Cu catalytic centers where redox/spin state dictates tertiary stability.",
    couplingInterface: "Embeds polarizable active-site force patch into global MM/ML force field around metal-coordinating residues.",
    recommendedDefault: false,
    computeCost: 7,
    scores: { thermodynamics: 14, kinetics: 8, environment: 10, quantumFidelity: 32, scalability: 10 },
  },
  {
    id: "polarizable_hydration",
    layerId: "electrodynamics_solvent",
    name: "Many-Body Polarizable Hydration Shell (MB-pol / AMOEBA Neural Field)",
    shortRole: "Dynamic water dipoles & hydrophobic dewetting",
    description:
      "Replaces static implicit solvent with a learned 3D hydration-density and induced-dipole field capturing local dielectric drop (ε: 78 → 12), THz collective water modes, and dewetting barriers during core collapse.",
    couplingInterface: "Couples bidirectional induced electric field E(r) with Layer 01 quantum bath and Layer 03 hydrophobic burial.",
    recommendedDefault: true,
    computeCost: 7,
    scores: { thermodynamics: 24, kinetics: 18, environment: 28, quantumFidelity: 16, scalability: 14 },
  },
  {
    id: "constant_ph_solver",
    layerId: "electrodynamics_solvent",
    name: "Dynamic Constant-pH & Redox Disulfide Solver",
    shortRole: "Live pKa titration & cysteine thiol-disulfide exchange",
    description:
      "Continuously updates titratable side-chain protonation (Asp, Glu, His, Lys, Cys) via coupled Poisson-Boltzmann/λ-dynamics and tracks reversible vs. scrambled disulfide bond topology under redox potential E_h.",
    couplingInterface: "Reads environmental pH, ionic strength I, and redox E_h; mutates charge & covalent connectivity graph live.",
    recommendedDefault: true,
    computeCost: 4,
    scores: { thermodynamics: 18, kinetics: 14, environment: 30, quantumFidelity: 8, scalability: 20 },
  },
  {
    id: "crowding_osmolytes",
    layerId: "classical_biochem",
    name: "Scaled-Particle Crowding & Osmolyte Transfer Operator",
    shortRole: "Cytosolic excluded volume, urea m-value & ΔCp",
    description:
      "Computes conformation-dependent solvent-accessible surface area transfer free energies (Tanford-Bolen urea/TMAO/salt) and scaled-particle crowding penalties favoring compact native or off-pathway molten-globule radii.",
    couplingInterface: "Injects analytical environmental potential ΔG_env(Q, R_g, E) directly into neural score/drift functions.",
    recommendedDefault: true,
    computeCost: 2,
    scores: { thermodynamics: 22, kinetics: 14, environment: 32, quantumFidelity: 4, scalability: 26 },
  },
  {
    id: "bioemu_flow",
    layerId: "generative_ml",
    name: "Environment-Conditioned SE(3) Flow Matching (BioEmu-Class)",
    shortRole: "100,000× accelerated thermodynamic ensemble sampling",
    description:
      "SE(3)-equivariant generative flow / diffusion backbone conditioned on sequence embeddings PLUS the environmental vector E(T, pH, Φ, ε, redox), trained jointly on MD trajectories and experimental ΔΔG stability assays (PPFT).",
    couplingInterface: "Proposes independent Boltzmann-weighted conformations and initializes transition-path bridges in seconds.",
    recommendedDefault: true,
    computeCost: 6,
    scores: { thermodynamics: 28, kinetics: 20, environment: 24, quantumFidelity: 10, scalability: 32 },
  },
  {
    id: "kramers_sde",
    layerId: "kinetics_cellular",
    name: "Quantum-Corrected Kramers-Langevin Schrödinger Bridge",
    shortRole: "Folding speed, transition-path time & kinetic traps",
    description:
      "Learns stochastic optimal-transport drift fields matching physical overdamped Langevin dynamics with state-dependent internal friction η_eff(r, Φ) and quantum tunneling factor κ_Q—predicting folding times τ_f and trap branching.",
    couplingInterface: "Integrates Layer 01/02/03 effective potential gradients to sample forward/backward folding paths.",
    recommendedDefault: true,
    computeCost: 5,
    scores: { thermodynamics: 16, kinetics: 34, environment: 20, quantumFidelity: 14, scalability: 22 },
  },
  {
    id: "cotrans_ribosome",
    layerId: "kinetics_cellular",
    name: "Co-Translational Ribosomal Exit Tunnel & Chaperone Boundary",
    shortRole: "Vectorial N→C chain growth & confinement forces",
    description:
      "Simulates sequential residue elongation L(t) = v_rib·t inside an electrostatic 100 Å cylindrical tunnel boundary with optional GroEL/Hsp70 holdase cycles, capturing kinetic trap avoidance invisible in bulk refolding.",
    couplingInterface: "Applies time-dependent chain masking and mechanical pulling boundary conditions to Layer 05 SDE integrator.",
    recommendedDefault: true,
    computeCost: 4,
    scores: { thermodynamics: 12, kinetics: 28, environment: 28, quantumFidelity: 4, scalability: 20 },
  },
  {
    id: "topology_committor",
    layerId: "topology_validation",
    name: "Variational Committor & Persistent Homology Loss",
    shortRole: "Transition-state identification & knot/void topology",
    description:
      "Computes neural committor probabilities q(x) (exact probability of reaching native before unfolding) plus Vietoris-Rips persistent homology of hydrophobic cavities and experimental HDX-MS / FRET observable matching.",
    couplingInterface: "Validates predicted folding rates and pathway fluxes against single-molecule tweezers & HDX-MS benchmarks.",
    recommendedDefault: true,
    computeCost: 3,
    scores: { thermodynamics: 18, kinetics: 26, environment: 14, quantumFidelity: 6, scalability: 24 },
  },
];
