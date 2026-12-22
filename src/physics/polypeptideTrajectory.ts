import type { ProteinArchetypeId, QcBioEnvState, QcBioSimulationResult } from "../types";

export type ResidueKind = "hydrophobic" | "polar" | "charged_pos" | "charged_neg" | "catalytic_cys";

export interface ResidueNode {
  index: number;
  code: string;
  kind: ResidueKind;
  x: number;
  y: number;
  z: number;
}

export interface ContactPair {
  i: number;
  j: number;
  distanceA: number; // in Angstroms
  kind: "hbond_quantum" | "disulfide" | "hydrophobic" | "non_native_trap";
}

export interface PolypeptideFrame {
  residues: ResidueNode[];
  contacts: ContactPair[];
  distanceMatrix: number[][]; // N x N distances in Angstroms
  radiusOfGyrationA: number;
  nativeContactFraction: number;
  activeStateLabel: string;
}

const AA_PALETTE: Array<{ code: string; kind: ResidueKind }> = [
  { code: "LEU", kind: "hydrophobic" },
  { code: "ALA", kind: "hydrophobic" },
  { code: "VAL", kind: "hydrophobic" },
  { code: "ILE", kind: "hydrophobic" },
  { code: "PHE", kind: "hydrophobic" },
  { code: "SER", kind: "polar" },
  { code: "THR", kind: "polar" },
  { code: "ASN", kind: "polar" },
  { code: "GLN", kind: "polar" },
  { code: "LYS", kind: "charged_pos" },
  { code: "ARG", kind: "charged_pos" },
  { code: "ASP", kind: "charged_neg" },
  { code: "GLU", kind: "charged_neg" },
  { code: "CYS", kind: "catalytic_cys" },
];

const N_CHAIN = 44; // Coarse-grained C-alpha chain representing domain fold cleanly for 3D + 44x44 contact map

function seededNoise(i: number, seed: number): number {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

function getResidueMetadata(archetypeId: ProteinArchetypeId): Array<{ code: string; kind: ResidueKind }> {
  const list: Array<{ code: string; kind: ResidueKind }> = [];
  const cysIndices =
    archetypeId === "rnase_a"
      ? new Set([5, 11, 17, 21, 25, 29, 34, 39])
      : archetypeId === "tim_barrel"
        ? new Set([14, 33])
        : new Set<number>();

  for (let i = 0; i < N_CHAIN; i++) {
    if (cysIndices.has(i)) {
      list.push({ code: "CYS", kind: "catalytic_cys" });
    } else if (i % 7 === 1 || i % 7 === 4) {
      list.push(AA_PALETTE[i % 5]); // hydrophobic core pattern
    } else if (i % 7 === 0 || i % 7 === 3) {
      list.push(AA_PALETTE[5 + (i % 4)]); // polar
    } else if (i % 7 === 2) {
      list.push(AA_PALETTE[9 + (i % 2)]); // positive
    } else {
      list.push(AA_PALETTE[11 + (i % 2)]); // negative
    }
  }
  return list;
}

function nativeCoords(archetypeId: ProteinArchetypeId, i: number): [number, number, number] {
  const t = i / (N_CHAIN - 1);
  const angle = i * 0.85;

  if (archetypeId === "villin_hp35") {
    // Compact 3-helix bundle
    const seg = Math.floor(t * 3);
    const u = (t * 3) % 1;
    const helixAngle = u * Math.PI * 6;
    const r = 0.55;
    if (seg === 0) {
      return [-1.15 + Math.cos(helixAngle) * r, -1.8 + u * 3.6, Math.sin(helixAngle) * r];
    } else if (seg === 1) {
      return [1.15 + Math.cos(helixAngle) * r, 1.8 - u * 3.6, 0.7 + Math.sin(helixAngle) * r];
    }
    return [Math.cos(helixAngle) * r, -1.7 + u * 3.4, -1.15 + Math.sin(helixAngle) * r];
  }

  if (archetypeId === "tim_barrel") {
    // 8-fold symmetric (beta/alpha) barrel
    const theta = t * Math.PI * 2;
    const wave = Math.sin(t * Math.PI * 16);
    const radius = 1.9 + 0.65 * wave;
    const y = Math.cos(t * Math.PI * 16) * 1.45;
    return [Math.cos(theta) * radius, y, Math.sin(theta) * radius];
  }

  if (archetypeId === "rfah") {
    // Native auto-inhibited alpha-helical hairpin
    if (t < 0.5) {
      const u = t * 2;
      const a = u * Math.PI * 9;
      return [-0.95 + Math.cos(a) * 0.52, -2.2 + u * 4.4, Math.sin(a) * 0.52];
    }
    const u = (t - 0.5) * 2;
    const a = u * Math.PI * 9;
    return [0.95 + Math.cos(a) * 0.52, 2.2 - u * 4.4, Math.sin(a) * 0.52];
  }

  // RNase A kidney-shaped alpha+beta fold bringing CYS pairs into proximity
  const phi = t * Math.PI * 2.4;
  const r = 1.55 + 0.65 * Math.cos(t * Math.PI * 5);
  const x = Math.cos(phi) * r + 0.35 * Math.sin(angle);
  const y = (t - 0.5) * 3.2 + 0.65 * Math.sin(phi * 2);
  const z = Math.sin(phi) * r * 0.85 + 0.35 * Math.cos(angle);
  return [x, y, z];
}

function metamorphicCoords(i: number): [number, number, number] {
  // RfaH alternate 5-strand SH3 beta-barrel fold
  const t = i / (N_CHAIN - 1);
  const strand = Math.floor(t * 5);
  const u = (t * 5) % 1;
  const dir = strand % 2 === 0 ? 1 : -1;
  const barrelAngle = (strand / 5) * Math.PI * 2;
  const r = 1.45;
  const y = dir * (-1.6 + u * 3.2);
  const pleat = Math.sin(u * Math.PI * 6) * 0.16;
  return [
    Math.cos(barrelAngle) * (r + pleat),
    y,
    Math.sin(barrelAngle) * (r + pleat),
  ];
}

function trappedCoords(archetypeId: ProteinArchetypeId, i: number): [number, number, number] {
  // Compact tangled off-pathway molten globule with non-native entanglement
  const t = i / (N_CHAIN - 1);
  const seed = archetypeId.length * 13;
  const a1 = t * Math.PI * 7.5;
  const a2 = t * Math.PI * 3.2;
  const r = 1.35 + 0.55 * Math.sin(a2);
  return [
    Math.cos(a1) * r + seededNoise(i, seed) * 0.75,
    Math.sin(a2) * 1.9 + seededNoise(i, seed + 1) * 0.65,
    Math.sin(a1) * r + seededNoise(i, seed + 2) * 0.75,
  ];
}

function unfoldedCoilCoords(i: number, env: QcBioEnvState): [number, number, number] {
  // Extended fluctuating random coil
  const t = i / (N_CHAIN - 1);
  const thermalJitter = ((env.temperatureK - 275) / 90) * 0.45;
  const x = (t - 0.5) * 7.4 + Math.sin(i * 0.7) * (0.6 + thermalJitter);
  const y = Math.cos(i * 0.52) * 1.45 + seededNoise(i, 7) * (0.6 + thermalJitter);
  const z = Math.sin(i * 0.44 + 1.1) * 1.5 + seededNoise(i, 19) * (0.6 + thermalJitter);
  return [x, y, z];
}

/**
 * Generates a synchronized 3D polypeptide frame & 2D inter-residue contact matrix
 * directly coupled to reaction coordinate Q and the active Q-CBio simulation result.
 */
export function generatePolypeptideFrame(
  qInput: number,
  env: QcBioEnvState,
  sim: QcBioSimulationResult
): PolypeptideFrame {
  const q = Math.max(0, Math.min(1, qInput));
  const meta = getResidueMetadata(env.archetypeId);

  const isTrapPath = sim.dominantRegime === "trap";
  const isMetamorphicPath = sim.dominantRegime === "metamorphic" && env.archetypeId === "rfah";
  const isUnfolded = sim.dominantRegime === "unfolded";

  // Co-translational vectorial bias: N-terminus folds earlier than C-terminus
  const residues: ResidueNode[] = [];
  for (let i = 0; i < N_CHAIN; i++) {
    const t = i / (N_CHAIN - 1);
    const localQ = env.coTranslational
      ? Math.max(0, Math.min(1, q * 1.55 - t * 0.55))
      : q;

    // Smooth folding transition curve
    const ease = localQ * localQ * (3 - 2 * localQ);
    const effectiveFold = isUnfolded ? ease * 0.28 : ease;

    const uPos = unfoldedCoilCoords(i, env);
    let targetPos: [number, number, number];

    if (isMetamorphicPath) {
      targetPos = metamorphicCoords(i);
    } else if (isTrapPath) {
      targetPos = trappedCoords(env.archetypeId, i);
    } else {
      targetPos = nativeCoords(env.archetypeId, i);
    }

    // Add subtle thermal breathing scaled by temperature & decoherence
    const thermalAmp = 0.04 + ((env.temperatureK - 275) / 90) * 0.09 * (1 - effectiveFold * 0.65);
    const x = uPos[0] + (targetPos[0] - uPos[0]) * effectiveFold + seededNoise(i, 101) * thermalAmp;
    const y = uPos[1] + (targetPos[1] - uPos[1]) * effectiveFold + seededNoise(i, 202) * thermalAmp;
    const z = uPos[2] + (targetPos[2] - uPos[2]) * effectiveFold + seededNoise(i, 303) * thermalAmp;

    residues.push({
      index: i,
      code: meta[i].code,
      kind: meta[i].kind,
      x,
      y,
      z,
    });
  }

  // Center coordinates & compute Radius of Gyration (scaled 1 scene unit ≈ 3.8 Å)
  const UNIT_TO_ANGSTROM = 3.8;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const r of residues) {
    cx += r.x;
    cy += r.y;
    cz += r.z;
  }
  cx /= N_CHAIN;
  cy /= N_CHAIN;
  cz /= N_CHAIN;

  let rgSqSum = 0;
  for (const r of residues) {
    r.x -= cx;
    r.y -= cy;
    r.z -= cz;
    rgSqSum += (r.x * r.x + r.y * r.y + r.z * r.z) * UNIT_TO_ANGSTROM * UNIT_TO_ANGSTROM;
  }
  const radiusOfGyrationA = Math.sqrt(rgSqSum / N_CHAIN);

  // Build N x N distance matrix (in Å) and identify physical contacts
  const distanceMatrix: number[][] = Array.from({ length: N_CHAIN }, () =>
    new Array<number>(N_CHAIN).fill(0)
  );
  const contacts: ContactPair[] = [];

  for (let i = 0; i < N_CHAIN; i++) {
    for (let j = i + 1; j < N_CHAIN; j++) {
      const dx = residues[i].x - residues[j].x;
      const dy = residues[i].y - residues[j].y;
      const dz = residues[i].z - residues[j].z;
      const distA = Math.sqrt(dx * dx + dy * dy + dz * dz) * UNIT_TO_ANGSTROM;
      distanceMatrix[i][j] = distA;
      distanceMatrix[j][i] = distA;

      if (j - i >= 3) {
        const bothCys =
          residues[i].kind === "catalytic_cys" && residues[j].kind === "catalytic_cys";
        if (bothCys && env.redoxOxidizing > 0.35 && distA < 9.5) {
          contacts.push({ i, j, distanceA: distA, kind: "disulfide" });
        } else if (distA < 6.8) {
          if (isTrapPath && (i + j) % 3 === 0) {
            contacts.push({ i, j, distanceA: distA, kind: "non_native_trap" });
          } else if (
            residues[i].kind === "hydrophobic" &&
            residues[j].kind === "hydrophobic"
          ) {
            contacts.push({ i, j, distanceA: distA, kind: "hydrophobic" });
          } else if (distA < 5.9) {
            contacts.push({ i, j, distanceA: distA, kind: "hbond_quantum" });
          }
        }
      }
    }
  }

  let activeStateLabel = "Cooperative Native Fold";
  if (q < 0.22 || isUnfolded) {
    activeStateLabel = "Extended Unfolded Ensemble";
  } else if (q < 0.58) {
    activeStateLabel = env.coTranslational
      ? "Co-Translational N-Terminal Nucleation"
      : "Hydrophobic Collapse / Molten Globule";
  } else if (isTrapPath) {
    activeStateLabel = "Kinetically Trapped Misfolded Basin";
  } else if (isMetamorphicPath) {
    activeStateLabel = "Metamorphic Alternate β-Barrel Fold";
  }

  return {
    residues,
    contacts,
    distanceMatrix,
    radiusOfGyrationA,
    nativeContactFraction: isTrapPath ? q * 0.48 : isUnfolded ? q * 0.24 : q,
    activeStateLabel,
  };
}
