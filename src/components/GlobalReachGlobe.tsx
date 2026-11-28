import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface HubNode {
  name: string;
  lat: number;
  lon: number;
  color: number;
}

const HUBS: HubNode[] = [
  { name: 'USA', lat: 39.8, lon: -98.5, color: 0x53b9f5 },
  { name: 'Canada', lat: 56.1, lon: -106.3, color: 0xb9a5ff },
  { name: 'UK', lat: 54.0, lon: -2.0, color: 0x70dcc0 },
  { name: 'Germany', lat: 51.1, lon: 10.4, color: 0x635bff },
  { name: 'UAE', lat: 24.4, lon: 54.3, color: 0x70dcc0 },
  { name: 'Singapore', lat: 1.35, lon: 103.8, color: 0x53b9f5 },
  { name: 'Japan', lat: 36.2, lon: 138.2, color: 0xb9a5ff },
  { name: 'Australia', lat: -25.2, lon: 133.7, color: 0x70dcc0 },
];

const CONNECTIONS: [number, number][] = [
  [0, 2], // USA - UK
  [0, 1], // USA - Canada
  [2, 3], // UK - Germany
  [3, 4], // Germany - UAE
  [4, 5], // UAE - Singapore
  [5, 6], // Singapore - Japan
  [5, 7], // Singapore - Australia
  [2, 4], // UK - UAE
  [0, 6], // USA - Japan
];

function latLonToVec3(lat: number, lon: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
  return out;
}

function createProceduralEarthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep indigo ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#1B194D');
  grad.addColorStop(0.5, '#15143E');
  grad.addColorStop(1, '#1E1B54');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Graticule gridlines
  ctx.strokeStyle = 'rgba(185, 165, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 20) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -80; lat <= 80; lat += 20) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Stylized continent silhouettes in soft sky-blue / lavender / mint dot-matrix + fill
  const continents: [number, number][][] = [
    // North America
    [
      [-165, 68], [-140, 70], [-95, 72], [-60, 55], [-55, 47], [-75, 35],
      [-82, 25], [-96, 20], [-105, 20], [-125, 42], [-145, 60],
    ],
    // South America
    [
      [-80, 11], [-62, 10], [-36, -6], [-40, -22], [-56, -38], [-68, -54],
      [-74, -46], [-72, -18], [-81, -4],
    ],
    // Europe
    [
      [-10, 36], [5, 38], [26, 41], [42, 46], [48, 66], [24, 70],
      [6, 61], [-4, 56], [-9, 43],
    ],
    // Africa
    [
      [-16, 16], [-6, 35], [32, 31], [43, 12], [50, 10], [40, -10],
      [34, -26], [20, -34], [12, -18], [8, 4], [-12, 6],
    ],
    // Asia + Middle East
    [
      [35, 35], [56, 25], [66, 24], [78, 8], [92, 21], [104, 2],
      [114, 22], [122, 32], [140, 42], [160, 62], [130, 72], [65, 70],
      [48, 46],
    ],
    // Australia
    [
      [114, -22], [130, -12], [142, -11], [153, -27], [148, -38],
      [135, -34], [116, -34],
    ],
  ];

  ctx.fillStyle = 'rgba(99, 91, 255, 0.35)';
  ctx.strokeStyle = 'rgba(83, 185, 245, 0.65)';
  ctx.lineWidth = 2;

  for (const poly of continents) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Subtle highlight dots across continent bounds
  ctx.fillStyle = 'rgba(112, 220, 192, 0.5)';
  for (let i = 0; i < 420; i++) {
    const lon = ((i * 73) % 340) - 170;
    const lat = ((i * 47) % 130) - 55;
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _mid = new THREE.Vector3();

export const GlobalReachGlobe: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0.3, 0.9, 5.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Warm key + cool hemisphere lighting rig
    const hemiLight = new THREE.HemisphereLight(0xb9a5ff, 0x1e1b4b, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x53b9f5, 0.9);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;

    // Composite Globe Group
    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = -0.8;
    globeGroup.rotation.x = 0.18;
    scene.add(globeGroup);

    const RADIUS = 1.55;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const earthTexture = createProceduralEarthTexture(maxAniso);

    // 1. Primary Globe Core
    const sphereGeo = new THREE.SphereGeometry(RADIUS, 48, 48);
    const sphereMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.42,
      metalness: 0.18,
    });
    const globeMesh = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(globeMesh);

    // 2. Outer translucent atmospheric shell
    const atmosGeo = new THREE.SphereGeometry(RADIUS * 1.045, 40, 40);
    const atmosMat = new THREE.MeshBasicMaterial({
      color: 0x635bff,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    globeGroup.add(atmosMesh);

    // 3. Equatorial / orbital metallic rings
    const ringGeo = new THREE.TorusGeometry(RADIUS * 1.24, 0.008, 12, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xb9a5ff,
      roughness: 0.25,
      metalness: 0.75,
      transparent: true,
      opacity: 0.45,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.25;
    ringMesh.rotation.y = 0.25;
    globeGroup.add(ringMesh);

    // 4. Hub markers & glowing rings
    const markerGeo = new THREE.SphereGeometry(0.042, 16, 16);
    const haloGeo = new THREE.RingGeometry(0.055, 0.085, 24);
    const disposables: Array<{ dispose: () => void }> = [
      sphereGeo,
      sphereMat,
      atmosGeo,
      atmosMat,
      ringGeo,
      ringMat,
      markerGeo,
      haloGeo,
      earthTexture,
      envTarget,
    ];

    const hubPositions: THREE.Vector3[] = [];
    for (const hub of HUBS) {
      const pos = latLonToVec3(hub.lat, hub.lon, RADIUS + 0.015, new THREE.Vector3());
      hubPositions.push(pos);

      const mMat = new THREE.MeshStandardMaterial({
        color: hub.color,
        emissive: hub.color,
        emissiveIntensity: 0.8,
        roughness: 0.2,
        metalness: 0.3,
      });
      const marker = new THREE.Mesh(markerGeo, mMat);
      marker.position.copy(pos);
      globeGroup.add(marker);
      disposables.push(mMat);

      const hMat = new THREE.MeshBasicMaterial({
        color: hub.color,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, hMat);
      halo.position.copy(pos);
      halo.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(halo);
      disposables.push(hMat);
    }

    // 5. Connection Arcs + Traveling Signal Beacons
    const arcCurves: THREE.QuadraticBezierCurve3[] = [];
    const packetGeo = new THREE.SphereGeometry(0.028, 12, 12);
    const packetMat = new THREE.MeshBasicMaterial({ color: 0x70dcc0 });
    disposables.push(packetGeo, packetMat);

    const packets: { mesh: THREE.Mesh; curveIndex: number; offset: number }[] = [];

    CONNECTIONS.forEach(([fromIdx, toIdx], idx) => {
      _p1.copy(hubPositions[fromIdx]);
      _p2.copy(hubPositions[toIdx]);
      const dist = _p1.distanceTo(_p2);
      _mid.copy(_p1).add(_p2).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + dist * 0.34);

      const curve = new THREE.QuadraticBezierCurve3(
        _p1.clone(),
        _mid.clone(),
        _p2.clone(),
      );
      arcCurves.push(curve);

      const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.0085, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x53b9f5 : 0x70dcc0,
        transparent: true,
        opacity: 0.72,
      });
      const arcMesh = new THREE.Mesh(tubeGeo, tubeMat);
      globeGroup.add(arcMesh);
      disposables.push(tubeGeo, tubeMat);

      const packet = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(packet);
      packets.push({ mesh: packet, curveIndex: idx, offset: (idx * 0.17) % 1 });
    });

    // 6. Subtle Ambient Background Particles
    const particleCount = 110;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.1 + ((i * 37) % 100) / 80;
      const theta = i * 2.39996;
      const y = (((i * 19) % 100) / 50 - 1) * 1.9;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x635bff,
      size: 0.032,
      transparent: true,
      opacity: 0.45,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);
    disposables.push(pGeo, pMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let isDragging = false;
    const onControlStart = () => {
      isDragging = true;
    };
    const onControlEnd = () => {
      isDragging = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    let frameId = 0;
    let disposed = false;
    const timer = new THREE.Timer();
    timer.connect(document);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(timestamp?: number) {
      if (disposed) return;
      timer.update(timestamp);
      const delta = Math.max(0, Math.min(timer.getDelta(), 0.05));
      const elapsed = timer.getElapsed();

      if (!isDragging) {
        globeGroup.rotation.y += delta * 0.18;
      }
      particles.rotation.y -= delta * 0.05;

      for (const pkt of packets) {
        const t = (elapsed * 0.28 + pkt.offset) % 1;
        arcCurves[pkt.curveIndex].getPoint(t, pkt.mesh.position);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      timer.dispose();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[340px] cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D GlobalReach network globe"
    />
  );
};
