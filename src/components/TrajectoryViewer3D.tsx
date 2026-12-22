import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type {
  ProteinArchetypeId,
  QcBioEnvState,
  QcBioSimulationResult,
} from "../types";
import { PROTEIN_ARCHETYPES } from "../physics/qcbioEngine";
import {
  generatePolypeptideFrame,
  type ResidueKind,
} from "../physics/polypeptideTrajectory";

interface TrajectoryViewer3DProps {
  env: QcBioEnvState;
  sim: QcBioSimulationResult;
  onChangeEnv: (patch: Partial<QcBioEnvState>) => void;
}

const RESIDUE_COLORS: Record<ResidueKind, number> = {
  hydrophobic: 0xd97706, // amber-gold hydrophobic core
  polar: 0x0d9488, // lab teal polar
  charged_pos: 0x2563eb, // calibrated cobalt positive
  charged_neg: 0xe11d48, // crimson negative
  catalytic_cys: 0xeab308, // sulfur cysteine / disulfide
};

// Reusable math helpers outside render loops (zero GC churn)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const TrajectoryViewer3D: React.FC<TrajectoryViewer3DProps> = ({
  env,
  sim,
  onChangeEnv,
}) => {
  const [qProgress, setQProgress] = useState<number>(0.85);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showHBonds, setShowHBonds] = useState<boolean>(true);
  const [showHydration, setShowHydration] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [hoveredPair, setHoveredPair] = useState<[number, number] | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const contactCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const frame = useMemo(
    () => generatePolypeptideFrame(qProgress, env, sim),
    [qProgress, env, sim]
  );

  // Refs synced to Three.js scene without tearing down WebGL context
  const sceneObjectsRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    proteinGroup?: THREE.Group;
    backboneMesh?: THREE.Mesh;
    residueInstances?: THREE.InstancedMesh;
    hbondLines?: THREE.LineSegments;
    disulfideLines?: THREE.LineSegments;
    trapLines?: THREE.LineSegments;
    hydrationInstances?: THREE.InstancedMesh;
    highlightLine?: THREE.Line;
    requestRender?: () => void;
    resetCamera?: () => void;
  }>({});

  // Playback scrubber loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setQProgress((prev) => {
        const next = prev + dt * 0.22;
        return next > 1 ? 0 : next;
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Initialize Three.js WebGL stage once inside isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(360, mount.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);
    scene.fog = new THREE.Fog(0xf8fafc, 16, 36);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(5.4, 3.6, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // Studio RoomEnvironment PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Balanced warm/cool 3-point studio lighting
    const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0xe2e8f0, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    keyLight.position.set(6, 9, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.7);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Subtle scientific stage grid + soft contact grounding plane
    const grid = new THREE.GridHelper(12, 24, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -3.0;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.55;
    scene.add(grid);

    const groundShadowGeo = new THREE.CircleGeometry(3.8, 48);
    const groundShadowMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const groundShadow = new THREE.Mesh(groundShadowGeo, groundShadowMat);
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.y = -2.98;
    scene.add(groundShadow);

    // Composite Protein Assembly Group (backbone + instanced residues + contact struts + hydration shell)
    const proteinGroup = new THREE.Group();
    scene.add(proteinGroup);

    const backboneMat = new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.12,
      clearcoat: 0.25,
    });
    const initialCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0.5, 0),
      new THREE.Vector3(1, 0, 0),
    ]);
    const backboneMesh = new THREE.Mesh(
      new THREE.TubeGeometry(initialCurve, 128, 0.095, 12, false),
      backboneMat
    );
    backboneMesh.castShadow = !isSoftwareGl;
    backboneMesh.receiveShadow = !isSoftwareGl;
    proteinGroup.add(backboneMesh);

    // Instanced Residue Side-Chain Spheres (distinct lower roughness for specular read)
    const residueGeo = new THREE.SphereGeometry(0.21, 18, 18);
    const residueMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.15,
    });
    const residueInstances = new THREE.InstancedMesh(residueGeo, residueMat, 44);
    residueInstances.frustumCulled = false;
    residueInstances.castShadow = !isSoftwareGl;
    residueInstances.receiveShadow = !isSoftwareGl;
    proteinGroup.add(residueInstances);

    // Contact Struts: Quantum H-bonds (teal), Disulfides (gold), Kinetic Traps (crimson-amber)
    const hbondLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x0d9488, transparent: true, opacity: 0.72 })
    );
    const disulfideLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.95 })
    );
    const trapLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.8 })
    );
    proteinGroup.add(hbondLines, disulfideLines, trapLines);

    // Highlight pair line (from 2D Contact Map hover)
    const highlightLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x2563eb })
    );
    highlightLine.visible = false;
    proteinGroup.add(highlightLine);

    // Hydration Shell dipole water cloud (InstancedMesh)
    const waterGeo = new THREE.OctahedronGeometry(0.075, 0);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const hydrationInstances = new THREE.InstancedMesh(waterGeo, waterMat, 64);
    hydrationInstances.frustumCulled = false;
    proteinGroup.add(hydrationInstances);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4;
    controls.maxDistance = 18;
    controls.target.set(0, 0, 0);

    // Paced on-demand render loop safe on both GPU and Software WebGL
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener("change", requestRender);

    const onResize = () => {
      if (!mount || disposed) return;
      const w = Math.max(320, mount.clientWidth);
      const h = Math.max(360, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(mount);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneObjectsRef.current = {
      renderer,
      scene,
      camera,
      controls,
      proteinGroup,
      backboneMesh,
      residueInstances,
      hbondLines,
      disulfideLines,
      trapLines,
      hydrationInstances,
      highlightLine,
      requestRender,
      resetCamera: () => {
        camera.position.set(5.4, 3.6, 8.2);
        controls.target.set(0, 0, 0);
        controls.update();
        requestRender();
      },
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("change", requestRender);
      controls.dispose();
      backboneMesh.geometry.dispose();
      backboneMat.dispose();
      residueGeo.dispose();
      residueMat.dispose();
      hbondLines.geometry.dispose();
      (hbondLines.material as THREE.Material).dispose();
      disulfideLines.geometry.dispose();
      (disulfideLines.material as THREE.Material).dispose();
      trapLines.geometry.dispose();
      (trapLines.material as THREE.Material).dispose();
      highlightLine.geometry.dispose();
      (highlightLine.material as THREE.Material).dispose();
      waterGeo.dispose();
      waterMat.dispose();
      groundShadowGeo.dispose();
      groundShadowMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      sceneObjectsRef.current = {};
    };
  }, []);

  // Update Three.js meshes whenever trajectory frame, toggles, or hovered pair changes
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (
      !obj.backboneMesh ||
      !obj.residueInstances ||
      !obj.hbondLines ||
      !obj.disulfideLines ||
      !obj.trapLines ||
      !obj.hydrationInstances ||
      !obj.highlightLine ||
      !obj.requestRender
    ) {
      return;
    }

    // 1. Update smooth CatmullRom TubeGeometry backbone
    const pts = frame.residues.map((r) => new THREE.Vector3(r.x, r.y, r.z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const nextTube = new THREE.TubeGeometry(curve, 140, 0.095, 10, false);
    obj.backboneMesh.geometry.dispose();
    obj.backboneMesh.geometry = nextTube;

    // 2. Update InstancedMesh residues
    for (let i = 0; i < frame.residues.length; i++) {
      const r = frame.residues[i];
      const isHighlighted =
        hoveredPair !== null && (hoveredPair[0] === i || hoveredPair[1] === i);
      _dummy.position.set(r.x, r.y, r.z);
      _dummy.scale.setScalar(isHighlighted ? 1.65 : r.kind === "catalytic_cys" ? 1.2 : 1.0);
      _dummy.updateMatrix();
      obj.residueInstances.setMatrixAt(i, _dummy.matrix);
      _color.setHex(isHighlighted ? 0x1d4ed8 : RESIDUE_COLORS[r.kind]);
      obj.residueInstances.setColorAt(i, _color);
    }
    obj.residueInstances.instanceMatrix.needsUpdate = true;
    if (obj.residueInstances.instanceColor) {
      obj.residueInstances.instanceColor.needsUpdate = true;
    }

    // 3. Update Contact Struts
    const hbondPos: number[] = [];
    const disulfPos: number[] = [];
    const trapPos: number[] = [];

    for (const c of frame.contacts) {
      const a = frame.residues[c.i];
      const b = frame.residues[c.j];
      if (c.kind === "disulfide") {
        disulfPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      } else if (c.kind === "non_native_trap") {
        trapPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      } else if (c.kind === "hbond_quantum" && showHBonds) {
        hbondPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }

    const updateLineGeo = (lines: THREE.LineSegments, arr: number[]) => {
      lines.geometry.dispose();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      lines.geometry = geo;
      lines.visible = arr.length > 0;
    };

    updateLineGeo(obj.hbondLines, hbondPos);
    updateLineGeo(obj.disulfideLines, disulfPos);
    updateLineGeo(obj.trapLines, trapPos);

    // 4. Update Hydration Shell dipole cloud around folding shell
    obj.hydrationInstances.visible = showHydration;
    if (showHydration) {
      const shellRadius = Math.max(2.1, frame.radiusOfGyrationA / 3.8 + 0.95);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < 64; i++) {
        const y = 1 - (i / 63) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i + qProgress * 0.8;
        const jitter = 0.85 + 0.3 * Math.sin(i * 2.1 + env.solventDielectric * 0.05);
        _dummy.position.set(
          Math.cos(theta) * r * shellRadius * jitter,
          y * shellRadius * jitter,
          Math.sin(theta) * r * shellRadius * jitter
        );
        _dummy.rotation.set(i * 0.4, theta, 0);
        _dummy.scale.setScalar(0.85 + (env.solventDielectric / 80) * 0.45);
        _dummy.updateMatrix();
        obj.hydrationInstances.setMatrixAt(i, _dummy.matrix);
      }
      obj.hydrationInstances.instanceMatrix.needsUpdate = true;
    }

    // 5. Highlight hovered contact pair
    if (hoveredPair) {
      const ra = frame.residues[hoveredPair[0]];
      const rb = frame.residues[hoveredPair[1]];
      _vecA.set(ra.x, ra.y, ra.z);
      _vecB.set(rb.x, rb.y, rb.z);
      obj.highlightLine.geometry.dispose();
      obj.highlightLine.geometry = new THREE.BufferGeometry().setFromPoints([_vecA, _vecB]);
      obj.highlightLine.visible = true;
    } else {
      obj.highlightLine.visible = false;
    }

    obj.requestRender();
  }, [frame, showHBonds, showHydration, hoveredPair, env.solventDielectric, qProgress]);

  // Draw Synchronized 2D Contact Map Heatmap onto crisp high-DPI canvas
  useEffect(() => {
    const canvas = contactCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const N = frame.residues.length;
    const size = 352;
    canvas.width = size;
    canvas.height = size;
    const cell = size / N;

    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const d = frame.distanceMatrix[i][j];
        let color = "#F8FAFC";
        if (i === j) {
          color = "#0F172A";
        } else if (d < 5.8) {
          color = "#0D9488"; // Quantum H-bond / tight contact
        } else if (d < 8.5) {
          color = "#2563EB"; // Core tertiary contact
        } else if (d < 13.0) {
          color = "#93C5FD"; // Secondary shell proximity
        } else if (d < 19.0) {
          color = "#E2E8F0"; // Intermediate distance
        }
        ctx.fillStyle = color;
        ctx.fillRect(i * cell, j * cell, Math.max(1, cell - 0.6), Math.max(1, cell - 0.6));
      }
    }

    // Highlight hovered pair crosshair
    if (hoveredPair) {
      const [hi, hj] = hoveredPair;
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hi * cell, hj * cell, cell, cell);
      ctx.strokeRect(hj * cell, hi * cell, cell, cell);
    }
  }, [frame, hoveredPair]);

  const protein = PROTEIN_ARCHETYPES[env.archetypeId];
  const hbondCount = frame.contacts.filter((c) => c.kind === "hbond_quantum").length;
  const disulfCount = frame.contacts.filter((c) => c.kind === "disulfide").length;
  const trapCount = frame.contacts.filter((c) => c.kind === "non_native_trap").length;

  const hoveredDist =
    hoveredPair !== null
      ? frame.distanceMatrix[hoveredPair[0]][hoveredPair[1]]
      : null;

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Procedural 3D Polypeptide Dynamics</span>
            <span aria-hidden="true">·</span>
            <span>Coupled to Active Q-CBio Environment ({env.temperatureK} K, {env.ureaMolar.toFixed(1)} M Urea, Φ={env.crowdingGL} g/L)</span>
          </div>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            3D Folding Trajectory &amp; Residue Contact Map Viewer
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Scrub the folding reaction coordinate Q from unfolded random coil to final basin.
            Hover any cell on the 2D Cα distance matrix to pinpoint the corresponding residue
            contact directly in 3D space.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <select
            aria-label="Select protein archetype for 3D viewer"
            value={env.archetypeId}
            onChange={(e) =>
              onChangeEnv({ archetypeId: e.target.value as ProteinArchetypeId })
            }
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {Object.values(PROTEIN_ARCHETYPES).map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortName} ({p.residues} aa)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split: Unobstructed 3D Viewport (Left/Center) + Synchronized Contact Matrix (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* 3D Viewport Card with Unified Collapsible Bottom Dock */}
        <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {/* Minimal Top-Left Spec Bar (solid background, never backdrop-blur over WebGL) */}
          <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-md border border-slate-200 bg-white/95 px-3.5 py-2 shadow-xs">
            <div className="text-xs font-semibold text-slate-900">
              {protein.shortName} · {frame.activeStateLabel}
            </div>
            <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-600">
              <span>Q = {qProgress.toFixed(2)}</span>
              <span>R_g = {frame.radiusOfGyrationA.toFixed(1)} Å</span>
              <span>H-Bonds: {hbondCount}</span>
              {disulfCount > 0 && <span>S–S: {disulfCount}</span>}
              {trapCount > 0 && (
                <span className="text-rose-600">Non-Native: {trapCount}</span>
              )}
            </div>
          </div>

          {/* Dedicated Isolated WebGL Canvas Mount */}
          <div
            ref={canvasMountRef}
            className="h-[540px] w-full cursor-grab active:cursor-grabbing"
          />

          {/* Collapsible Bottom Control Dock (Zero Side-Panel Occlusion, No backdrop-blur) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center px-4">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Show Controls
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Hide Controls
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto flex w-full max-w-[780px] flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
                {/* Play / Pause */}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Play Fold
                    </>
                  )}
                </button>

                {/* Q Scrubber */}
                <div className="flex flex-1 min-w-[180px] items-center gap-2.5">
                  <span className="font-mono text-[11px] font-medium text-slate-600 whitespace-nowrap">
                    Q={qProgress.toFixed(2)}
                  </span>
                  <input
                    type="range"
                    aria-label="Folding reaction coordinate Q"
                    min={0}
                    max={1}
                    step={0.01}
                    value={qProgress}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setQProgress(parseFloat(e.target.value));
                    }}
                    className="lab-slider"
                  />
                </div>

                {/* Layer Toggles */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHBonds((s) => !s)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      showHBonds
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    H-Bonds
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHydration((s) => !s)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      showHydration
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Hydration
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneObjectsRef.current.resetCamera?.()}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset View
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Synchronized 2D Residue Contact Map & Legend */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Synchronized Cα Contact Matrix
              </h2>
              <span className="font-mono text-[11px] text-slate-500">44 × 44 nodes</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Hover matrix cells to highlight inter-residue distance &amp; contacts in 3D.
            </p>

            <div className="mt-3 flex justify-center">
              <canvas
                ref={contactCanvasRef}
                className="h-[320px] w-[320px] cursor-crosshair rounded border border-slate-200"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const i = Math.min(
                    frame.residues.length - 1,
                    Math.max(
                      0,
                      Math.floor(((e.clientX - rect.left) / rect.width) * frame.residues.length)
                    )
                  );
                  const j = Math.min(
                    frame.residues.length - 1,
                    Math.max(
                      0,
                      Math.floor(((e.clientY - rect.top) / rect.height) * frame.residues.length)
                    )
                  );
                  setHoveredPair([i, j]);
                }}
                onMouseLeave={() => setHoveredPair(null)}
              />
            </div>

            {/* Distance Color Ramp Legend */}
            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-teal-600 inline-block" />
                &lt;5.8 Å
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 inline-block" />
                &lt;8.5 Å
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-300 inline-block" />
                &lt;13 Å
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 inline-block" />
                &gt;13 Å
              </span>
            </div>

            {/* Live Pair Probe Readout */}
            <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs tabular-nums">
              {hoveredPair && hoveredDist !== null ? (
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900">
                    {frame.residues[hoveredPair[0]].code}-{hoveredPair[0] + 1} ↔{" "}
                    {frame.residues[hoveredPair[1]].code}-{hoveredPair[1] + 1}
                  </div>
                  <div className="text-slate-600">
                    Cα Distance: <span className="text-blue-700 font-semibold">{hoveredDist.toFixed(2)} Å</span>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">
                  Hover matrix cell (i, j) to inspect residue pair geometry
                </div>
              )}
            </div>
          </div>

          {/* Residue Chemical Color Key */}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="text-[11px] font-semibold text-slate-700">
              3D Residue Chemistry Key
            </div>
            <div className="mt-2 grid grid-cols-2 gap-y-1.5 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-600 inline-block" />
                Hydrophobic Core
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600 inline-block" />
                Polar / H-Bonding
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block" />
                Positively Charged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600 inline-block" />
                Negatively Charged
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-500 inline-block" />
                Cysteine (Disulfide)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400 inline-block" />
                Hydration Dipoles
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
