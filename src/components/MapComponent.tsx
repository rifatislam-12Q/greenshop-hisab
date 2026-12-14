import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getBangladeshDistrictPolygons, MAJOR_RIVERS_2D, Vec2 } from '../data/bangladeshGeo';
import { DIVISIONS } from '../data/districtsData';
import { DistrictData, DivisionId } from '../types/district';
import { formatBnMtCompact, formatBnPercent } from '../utils/bengaliFormat';
import {
  createBathymetryTexture,
  createContactShadowTexture,
  detectSoftwareWebGL,
} from '../utils/webglUtils';

interface MapComponentProps {
  selectedDistrict: DistrictData | null;
  activeDivision: DivisionId | 'all';
  theme: 'dark' | 'light';
  showRivers: boolean;
  resetSignal: number;
  onSelectDistrict: (district: DistrictData | null) => void;
  onSoftwareGlDetected?: (isSoftware: boolean) => void;
}

interface DistrictRuntimeEntry {
  district: DistrictData;
  group: THREE.Group;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  edgeMaterial: THREE.LineBasicMaterial;
  centroid3D: THREE.Vector3;
  baseHeight: number;
  currentLift: number;
  targetLift: number;
  baseColorDark: THREE.Color;
  baseColorLight: THREE.Color;
}

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  district: DistrictData | null;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.4, 13.8, 12.2);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0.2, 0.2, 0.2);

// Pre-allocated math helpers for zero GC in render loop
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _emissiveColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _projVec = new THREE.Vector3();

export const MapComponent: React.FC<MapComponentProps> = ({
  selectedDistrict,
  activeDivision,
  theme,
  showRivers,
  resetSignal,
  onSelectDistrict,
  onSoftwareGlDetected,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    district: null,
  });
  const [webglLost, setWebglLost] = useState(false);

  // Refs bridging React props into the persistent Three.js loop
  const selectedIdRef = useRef<string | null>(selectedDistrict?.id ?? null);
  const activeDivisionRef = useRef<DivisionId | 'all'>(activeDivision);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const showRiversRef = useRef<boolean>(showRivers);
  const onSelectRef = useRef(onSelectDistrict);
  const onSoftwareGlRef = useRef(onSoftwareGlDetected);

  // Imperative scene control handles
  const controlsApiRef = useRef<{
    focusDistrict: (id: string | null) => void;
    focusDivision: (div: DivisionId | 'all') => void;
    resetCamera: () => void;
    syncTheme: (mode: 'dark' | 'light') => void;
    syncRivers: (visible: boolean) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectDistrict;
  }, [onSelectDistrict]);

  useEffect(() => {
    onSoftwareGlRef.current = onSoftwareGlDetected;
  }, [onSoftwareGlDetected]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    onSoftwareGlRef.current?.(isSoftwareGl);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color('#0B1117');
    const lightBg = new THREE.Color('#F3F1EC');
    scene.background = themeRef.current === 'dark' ? darkBg.clone() : lightBg.clone();
    scene.fog = new THREE.FogExp2(
      themeRef.current === 'dark' ? 0x0b1117 : 0xf3f1ec,
      0.015,
    );

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.copy(DEFAULT_CAMERA_POS);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.55);
    keyLight.position.set(10, 18, 11);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    rimLight.position.set(-12, 9, -11);
    scene.add(rimLight);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAMERA_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.panSpeed = 0.85;

    // Disposables tracking
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    // 1. Composite Cartographic Pedestal & Ocean Platter
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let oceanTexDark = createBathymetryTexture(true, maxAniso);
    let oceanTexLight = createBathymetryTexture(false, maxAniso);
    texturesToDispose.push(oceanTexDark, oceanTexLight);

    const oceanGeo = new THREE.CylinderGeometry(9.6, 9.6, 0.24, 96);
    geometriesToDispose.push(oceanGeo);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: themeRef.current === 'dark' ? oceanTexDark : oceanTexLight,
      roughness: 0.72,
      metalness: 0.12,
    });
    materialsToDispose.push(oceanMat);
    const oceanDisc = new THREE.Mesh(oceanGeo, oceanMat);
    oceanDisc.position.y = -0.14;
    oceanDisc.receiveShadow = true;
    pedestalGroup.add(oceanDisc);

    const plinthGeo = new THREE.CylinderGeometry(9.95, 10.15, 0.36, 96);
    geometriesToDispose.push(plinthGeo);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? 0x16202b : 0xd6d3cd,
      roughness: 0.48,
      metalness: 0.35,
    });
    materialsToDispose.push(plinthMat);
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.34;
    plinthMesh.receiveShadow = true;
    pedestalGroup.add(plinthMesh);

    const bezelRingGeo = new THREE.TorusGeometry(9.72, 0.045, 12, 96);
    bezelRingGeo.rotateX(Math.PI / 2);
    geometriesToDispose.push(bezelRingGeo);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.32,
      metalness: 0.72,
    });
    materialsToDispose.push(bezelMat);
    const bezelMesh = new THREE.Mesh(bezelRingGeo, bezelMat);
    bezelMesh.position.y = -0.02;
    pedestalGroup.add(bezelMesh);

    const shadowTex = createContactShadowTexture();
    texturesToDispose.push(shadowTex);
    const contactPlaneGeo = new THREE.PlaneGeometry(16, 16);
    contactPlaneGeo.rotateX(-Math.PI / 2);
    geometriesToDispose.push(contactPlaneGeo);
    const contactPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    materialsToDispose.push(contactPlaneMat);
    const contactPlane = new THREE.Mesh(contactPlaneGeo, contactPlaneMat);
    contactPlane.position.y = -0.005;
    pedestalGroup.add(contactPlane);

    // 2. Build all 64 Extruded District Meshes
    const districtEntries: DistrictRuntimeEntry[] = [];
    const entriesById = new Map<string, DistrictRuntimeEntry>();
    const clickableMeshes: THREE.Object3D[] = [];
    const mapRoot = new THREE.Group();
    scene.add(mapRoot);

    const districtPolygons = getBangladeshDistrictPolygons();

    districtPolygons.forEach(({ district, centroid, vertices }) => {
      const shape = new THREE.Shape();
      vertices.forEach((v: Vec2, idx: number) => {
        if (idx === 0) shape.moveTo(v.x, v.y);
        else shape.lineTo(v.x, v.y);
      });
      shape.closePath();

      const baseHeight = 0.24 + (district.elevationFactor - 0.8) * 0.18;
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: baseHeight,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.022,
        bevelSegments: 2,
        curveSegments: 4,
      });
      extrudeGeo.rotateX(-Math.PI / 2);
      extrudeGeo.computeVertexNormals();
      geometriesToDispose.push(extrudeGeo);

      const divMeta = DIVISIONS[district.division];
      const baseDark = new THREE.Color(divMeta.colorDark);
      const baseLight = new THREE.Color(divMeta.colorLight);

      // Subtle deterministic tonal variance per district so borders feel crisp
      const hashShift = ((district.nameEn.charCodeAt(0) * 17 + district.areaKm2) % 10) / 10;
      baseDark.offsetHSL((hashShift - 0.5) * 0.02, 0, (hashShift - 0.5) * 0.045);
      baseLight.offsetHSL((hashShift - 0.5) * 0.02, 0, (hashShift - 0.5) * 0.035);

      const mat = new THREE.MeshStandardMaterial({
        color: themeRef.current === 'dark' ? baseDark : baseLight,
        roughness: 0.58,
        metalness: 0.1,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });
      materialsToDispose.push(mat);

      const mesh = new THREE.Mesh(extrudeGeo, mat);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      mesh.layers.enable(1); // Layer 1 for fast raycasting
      mesh.userData.districtId = district.id;

      // Crisp edge outline
      const edgesGeo = new THREE.EdgesGeometry(extrudeGeo, 28);
      geometriesToDispose.push(edgesGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: themeRef.current === 'dark' ? 0x64748b : 0x475569,
        transparent: true,
        opacity: themeRef.current === 'dark' ? 0.52 : 0.45,
      });
      materialsToDispose.push(edgeMat);
      const edges = new THREE.LineSegments(edgesGeo, edgeMat);
      mesh.add(edges);

      const group = new THREE.Group();
      group.add(mesh);
      mapRoot.add(group);

      clickableMeshes.push(mesh);

      const entry: DistrictRuntimeEntry = {
        district,
        group,
        mesh,
        material: mat,
        edgeMaterial: edgeMat,
        centroid3D: new THREE.Vector3(centroid.x, baseHeight + 0.03, -centroid.y),
        baseHeight,
        currentLift: 0,
        targetLift: 0,
        baseColorDark: baseDark,
        baseColorLight: baseLight,
      };
      districtEntries.push(entry);
      entriesById.set(district.id, entry);
    });

    // 3. Major Rivers Layer
    const riversGroup = new THREE.Group();
    riversGroup.visible = showRiversRef.current;
    mapRoot.add(riversGroup);

    const riverMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? 0x38bdf8 : 0x0284c7,
      roughness: 0.22,
      metalness: 0.45,
      emissive: new THREE.Color(themeRef.current === 'dark' ? 0x0c4a6e : 0x0369a1),
      emissiveIntensity: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    materialsToDispose.push(riverMat);

    MAJOR_RIVERS_2D.forEach((river) => {
      const pts = river.points.map((p) => new THREE.Vector3(p.x, 0.315, -p.y));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.036, 8, false);
      geometriesToDispose.push(tubeGeo);
      const riverMesh = new THREE.Mesh(tubeGeo, riverMat);
      riversGroup.add(riverMesh);
    });

    // 4. Composite 3-Part 3D Beacon Pin for Selected District
    const beaconGroup = new THREE.Group();
    beaconGroup.visible = false;
    scene.add(beaconGroup);

    const pinBaseGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.04, 24);
    const pinStemGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.65, 12);
    const pinGemGeo = new THREE.OctahedronGeometry(0.14, 0);
    const pinHaloGeo = new THREE.RingGeometry(0.24, 0.31, 32);
    pinHaloGeo.rotateX(-Math.PI / 2);
    geometriesToDispose.push(pinBaseGeo, pinStemGeo, pinGemGeo, pinHaloGeo);

    const pinMetalMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.85,
    });
    const pinGemMat = new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    const pinHaloMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    materialsToDispose.push(pinMetalMat, pinGemMat, pinHaloMat);

    const pinBase = new THREE.Mesh(pinBaseGeo, pinMetalMat);
    pinBase.position.y = 0.02;
    const pinStem = new THREE.Mesh(pinStemGeo, pinMetalMat);
    pinStem.position.y = 0.35;
    const pinGem = new THREE.Mesh(pinGemGeo, pinGemMat);
    pinGem.position.y = 0.78;
    const pinHalo = new THREE.Mesh(pinHaloGeo, pinHaloMat);
    pinHalo.position.y = 0.015;
    beaconGroup.add(pinBase, pinStem, pinGem, pinHalo);

    // Raycasting & Animation State
    _raycaster.layers.set(1);
    let hoveredId: string | null = null;
    let cameraAnimating = false;
    _targetCamPos.copy(DEFAULT_CAMERA_POS);
    _targetLookAt.copy(DEFAULT_CAMERA_TARGET);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;
    const timer = new THREE.Timer();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender() {
      if (isDisposed) return;
      renderDirty = false;

      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      const isDark = themeRef.current === 'dark';
      const selectedId = selectedIdRef.current;
      const activeDiv = activeDivisionRef.current;
      let needsAnotherFrame = false;

      // Update district lifts & material states smoothly
      for (let i = 0; i < districtEntries.length; i++) {
        const entry = districtEntries[i];
        const isSelected = entry.district.id === selectedId;
        const isHovered = entry.district.id === hoveredId;
        const matchesDiv = activeDiv === 'all' || entry.district.division === activeDiv;

        if (isSelected) {
          entry.targetLift = 0.44;
        } else if (isHovered) {
          entry.targetLift = 0.22;
        } else if (activeDiv !== 'all' && matchesDiv) {
          entry.targetLift = 0.1;
        } else {
          entry.targetLift = 0;
        }

        const prevLift = entry.currentLift;
        entry.currentLift = THREE.MathUtils.damp(entry.currentLift, entry.targetLift, 11, dt);
        if (Math.abs(entry.currentLift - entry.targetLift) > 0.001) {
          needsAnotherFrame = true;
        } else {
          entry.currentLift = entry.targetLift;
        }
        if (Math.abs(entry.currentLift - prevLift) > 0.0001) {
          entry.group.position.y = entry.currentLift;
        }

        // Target PBR Color & Emissive
        const baseColor = isDark ? entry.baseColorDark : entry.baseColorLight;
        _targetColor.copy(baseColor);

        if (isSelected) {
          _targetColor.set(isDark ? '#10B981' : '#059669');
          _emissiveColor.set(isDark ? '#065F46' : '#047857');
        } else if (isHovered) {
          _targetColor.lerp(
            _emissiveColor.set(isDark ? '#34D399' : '#10B981'),
            0.42,
          );
          _emissiveColor.set(isDark ? '#064E3B' : '#065F46');
        } else if (!matchesDiv) {
          _targetColor.lerp(_emissiveColor.set(isDark ? '#111827' : '#E7E5E4'), 0.65);
          _emissiveColor.setHex(0x000000);
        } else {
          _emissiveColor.setHex(0x000000);
        }

        entry.material.color.lerp(_targetColor, Math.min(1, dt * 14));
        entry.material.emissive.lerp(_emissiveColor, Math.min(1, dt * 14));
        entry.material.emissiveIntensity = isSelected ? 0.38 : isHovered ? 0.22 : 0;

        entry.edgeMaterial.color.setHex(
          isSelected ? (isDark ? 0xa7f3d0 : 0x064e3b) : isDark ? 0x94a3b8 : 0x475569,
        );
        entry.edgeMaterial.opacity = isSelected ? 0.95 : !matchesDiv ? 0.18 : isDark ? 0.55 : 0.48;
      }

      // Update beacon pin position on selected district
      if (selectedId) {
        const selEntry = entriesById.get(selectedId);
        if (selEntry) {
          beaconGroup.visible = true;
          beaconGroup.position.set(
            selEntry.centroid3D.x,
            selEntry.centroid3D.y + selEntry.currentLift,
            selEntry.centroid3D.z,
          );
          pinGem.rotation.y += dt * 1.4;
          if (!isSoftwareGl) {
            needsAnotherFrame = true;
          }
        }
      } else {
        beaconGroup.visible = false;
      }

      // Smooth camera transition
      if (cameraAnimating) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.5, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, 6.0, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, 6.0, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, 6.0, dt);

        const posDelta = camera.position.distanceTo(_targetCamPos);
        const tgtDelta = controls.target.distanceTo(_targetLookAt);
        if (posDelta < 0.03 && tgtDelta < 0.03) {
          cameraAnimating = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      const controlsChanged = controls.update();
      if (controlsChanged && controls.enableDamping) {
        needsAnotherFrame = true;
      }

      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (renderDirty || needsAnotherFrame) {
          requestRender();
        }
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    }

    function requestRender() {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      timer.update();
      frameId = requestAnimationFrame(stepAndRender);
    }

    // Cancel scripted camera fly-to when user manually grabs OrbitControls
    const onControlStart = () => {
      cameraAnimating = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Pointer hover & click tracking (distinguish click from drag)
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverRaycast = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return {
        localX: clientX - rect.left,
        localY: clientY - rect.top,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverRaycast < 32) return;
      lastHoverRaycast = now;

      const { localX, localY } = updateNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(clickableMeshes, false);

      if (hits.length > 0) {
        const distId = hits[0].object.userData.districtId as string;
        const entry = entriesById.get(distId);
        if (entry) {
          if (hoveredId !== distId) {
            hoveredId = distId;
            renderer.domElement.style.cursor = 'pointer';
            requestRender();
          }
          setTooltip({
            visible: true,
            x: localX,
            y: localY,
            district: entry.district,
          });
          return;
        }
      }

      if (hoveredId !== null) {
        hoveredId = null;
        renderer.domElement.style.cursor = 'grab';
        requestRender();
      }
      setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    const onPointerLeave = () => {
      if (hoveredId !== null) {
        hoveredId = null;
        renderer.domElement.style.cursor = 'default';
        requestRender();
      }
      setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    const onPointerUp = (e: PointerEvent) => {
      const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dragDist > 6) return; // Was an orbit/pan drag, not a click

      updateNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(clickableMeshes, false);

      if (hits.length > 0) {
        const distId = hits[0].object.userData.districtId as string;
        const entry = entriesById.get(distId);
        if (entry) {
          onSelectRef.current(entry.district);
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Resize observer
    const handleResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Expose imperative controls to React prop effects
    controlsApiRef.current = {
      focusDistrict: (id: string | null) => {
        if (!id) {
          _targetCamPos.copy(DEFAULT_CAMERA_POS);
          _targetLookAt.copy(DEFAULT_CAMERA_TARGET);
          cameraAnimating = true;
          requestRender();
          return;
        }
        const entry = entriesById.get(id);
        if (!entry) return;
        // Shift lookAt slightly right on desktop so district sits cleanly left of the right-hand drawer
        const isWide = (container.clientWidth || window.innerWidth) >= 1024;
        const xOffset = isWide ? 1.15 : 0;
        _projVec.copy(entry.centroid3D);
        _targetLookAt.set(_projVec.x + xOffset, _projVec.y + 0.25, _projVec.z);
        _targetCamPos.set(_projVec.x + xOffset + 0.6, 6.2, _projVec.z + 5.8);
        cameraAnimating = true;
        requestRender();
      },
      focusDivision: (div: DivisionId | 'all') => {
        if (div === 'all') {
          _targetCamPos.copy(DEFAULT_CAMERA_POS);
          _targetLookAt.copy(DEFAULT_CAMERA_TARGET);
          cameraAnimating = true;
          requestRender();
          return;
        }
        const matching = districtEntries.filter((e) => e.district.division === div);
        if (matching.length === 0) return;
        let sx = 0;
        let sz = 0;
        matching.forEach((m) => {
          sx += m.centroid3D.x;
          sz += m.centroid3D.z;
        });
        sx /= matching.length;
        sz /= matching.length;
        _targetLookAt.set(sx, 0.25, sz);
        _targetCamPos.set(sx + 0.5, 9.4, sz + 8.6);
        cameraAnimating = true;
        requestRender();
      },
      resetCamera: () => {
        _targetCamPos.copy(DEFAULT_CAMERA_POS);
        _targetLookAt.copy(DEFAULT_CAMERA_TARGET);
        cameraAnimating = true;
        requestRender();
      },
      syncTheme: (mode: 'dark' | 'light') => {
        const isDark = mode === 'dark';
        const bgColor = isDark ? darkBg : lightBg;
        scene.background = bgColor.clone();
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(bgColor);
        }
        oceanMat.map = isDark ? oceanTexDark : oceanTexLight;
        oceanMat.needsUpdate = true;
        plinthMat.color.setHex(isDark ? 0x16202b : 0xd6d3cd);
        riverMat.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
        riverMat.emissive.setHex(isDark ? 0x0c4a6e : 0x0369a1);
        requestRender();
      },
      syncRivers: (visible: boolean) => {
        riversGroup.visible = visible;
        requestRender();
      },
      requestRender,
    };

    // Pre-warm shaders on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      isDisposed = true;
      timer.dispose();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      controlsApiRef.current = null;
    };
  }, []);

  // Sync React props to Three.js scene
  useEffect(() => {
    const nextId = selectedDistrict?.id ?? null;
    if (selectedIdRef.current !== nextId) {
      selectedIdRef.current = nextId;
      controlsApiRef.current?.focusDistrict(nextId);
    }
  }, [selectedDistrict]);

  useEffect(() => {
    activeDivisionRef.current = activeDivision;
    if (!selectedIdRef.current) {
      controlsApiRef.current?.focusDivision(activeDivision);
    } else {
      controlsApiRef.current?.requestRender();
    }
  }, [activeDivision]);

  useEffect(() => {
    themeRef.current = theme;
    controlsApiRef.current?.syncTheme(theme);
  }, [theme]);

  useEffect(() => {
    showRiversRef.current = showRivers;
    controlsApiRef.current?.syncRivers(showRivers);
  }, [showRivers]);

  useEffect(() => {
    if (resetSignal > 0) {
      controlsApiRef.current?.resetCamera();
    }
  }, [resetSignal]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating Hover Tooltip */}
      {tooltip.visible && tooltip.district && (
        <div
          className="pointer-events-none absolute z-20 px-3.5 py-2.5 rounded-lg border border-stone-300/80 dark:border-white/15 bg-white/95 dark:bg-[#111923]/95 shadow-lg transition-opacity duration-150 max-w-[260px]"
          style={{
            left: Math.min(tooltip.x + 16, window.innerWidth - 270),
            top: Math.max(tooltip.y - 72, 72),
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-bengali text-sm font-bold text-stone-900 dark:text-white">
              {tooltip.district.nameBn}
            </span>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
              {tooltip.district.divisionNameBn}
            </span>
          </div>
          <div className="text-[11px] font-mono-tabular text-stone-600 dark:text-slate-300 mt-1">
            ২০২৬ উৎপাদন: {formatBnMtCompact(tooltip.district.agriculture.totalProductionMt)} · অপচয়{' '}
            <span className="text-amber-700 dark:text-amber-400 font-semibold">
              {formatBnPercent(tooltip.district.agriculture.weightedLossPercent)}
            </span>
          </div>
          <div className="text-[10.5px] text-stone-500 dark:text-slate-400 mt-0.5">
            বিস্তারিত ও ফসলের হিসাব দেখতে ক্লিক করুন
          </div>
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {webglLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-100/95 dark:bg-[#0B1117]/95 p-6 text-center">
          <div className="max-w-sm space-y-2">
            <h2 className="font-bengali text-lg font-semibold text-stone-900 dark:text-white">
              ৩ডি মানচিত্র সাময়িকভাবে বিরতিতে রয়েছে
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-400">
              গ্রাফিক্স সংযোগ বিচ্ছিন্ন হয়েছে। তবে আপনি বাম পাশের &lsquo;জেলা তালিকা&rsquo; থেকে ৬৪টি জেলার ২০২৬ সালের সম্পূর্ণ ফসল ও অপচয়ের হিসাব দেখতে পারবেন।
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
