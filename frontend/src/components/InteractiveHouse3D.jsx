import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  RotateCw,
  Sun,
  Moon,
  Layers,
  Car,
  Route,
  Zap,
  Home,
  ArrowRight,
  Bed,
} from 'lucide-react';

const PART_INFO = {
  floors: {
    idTitle: 'Struktur Lantai & Atap',
    enTitle: 'Floors & Roof Structure',
    idDesc: 'Klik atap/dinding rumah atau tombol Lantai untuk mengubah jumlah tingkat bangunan.',
    enDesc: 'Click the roof/upper walls or Floors button to change the number of stories.',
  },
  rooms: {
    idTitle: 'Fasad Bangunan & Ruang',
    enTitle: 'Building Facade & Rooms',
    idDesc: 'Proporsi luas bangunan dan jumlah kamar tidur ditampilkan langsung pada fasad.',
    enDesc: 'Building footprint and bedroom count are proportionally visualized on the facade.',
  },
  garage: {
    idTitle: 'Carport & Kapasitas Parkir',
    enTitle: 'Carport & Parking Capacity',
    idDesc: 'Klik area carport untuk mengganti kapasitas parkir (tanpa garasi, 1 mobil, atau 2+ mobil).',
    enDesc: 'Click the carport area to cycle parking capacity (0, 1, or 2+ cars).',
  },
  road: {
    idTitle: 'Lebar Akses Jalan Depan',
    enTitle: 'Front Street Width',
    idDesc: 'Klik jalan aspal di depan rumah untuk menguji akses gang motor, 1 mobil, atau 2 mobil papasan.',
    enDesc: 'Click the front street to toggle motorbike alley, single-car, or two-car passing road.',
  },
  land: {
    idTitle: 'Luas Kavling Tanah',
    enTitle: 'Land Plot Area',
    idDesc: 'Ukuran halaman dan kavling menyesuaikan luas tanah yang dikalikan nilai tanah kecamatan.',
    enDesc: 'Yard and plot dimensions scale dynamically with land area.',
  },
  electricity: {
    idTitle: 'Daya Listrik & Panel Surya',
    enTitle: 'Electrical Capacity & Solar',
    idDesc: 'Daya >= 3.500 VA memunculkan panel surya modern pada bidang atap.',
    enDesc: 'Capacity >= 3,500 VA adds modern rooftop solar panels.',
  },
  shm: {
    idTitle: 'Pilar Legalitas Sertifikat',
    enTitle: 'Title Status Pillar',
    idDesc: 'Klik pilar gerbang depan untuk membandingkan status SHM Hak Milik vs Non-SHM/HGB.',
    enDesc: 'Click the front gate pillar to toggle valid SHM Freehold vs Non-SHM/HGB.',
  },
};

function createCarMesh(bodyColor = 0x1e3a8a, isNight = false, partKey = 'garage') {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.3,
    metalness: 0.55,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.15,
    metalness: 0.75,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: isNight ? 0xfacc15 : 0x000000,
    emissiveIntensity: isNight ? 1.4 : 0,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.33, 1.98), bodyMat);
  lower.position.y = 0.27;
  lower.castShadow = true;
  lower.userData.partKey = partKey;
  car.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.27, 1.06), cabinMat);
  upper.position.set(0, 0.54, -0.1);
  upper.castShadow = true;
  upper.userData.partKey = partKey;
  car.add(upper);

  const wheelGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.13, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-0.49, 0.17, 0.6],
    [0.49, 0.17, 0.6],
    [-0.49, 0.17, -0.6],
    [0.49, 0.17, -0.6],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.userData.partKey = partKey;
    car.add(w);
  });

  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, 0.05), lightMat);
  hl1.position.set(-0.31, 0.31, 1.0);
  const hl2 = hl1.clone();
  hl2.position.x = 0.31;
  car.add(hl1, hl2);

  car.userData.partKey = partKey;
  return car;
}

function createMotorbikeMesh(isNight = false) {
  const bike = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.9), frameMat);
  body.position.y = 0.31;
  body.userData.partKey = 'road';
  bike.add(body);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), darkMat);
  seat.position.set(0, 0.5, -0.08);
  bike.add(seat);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 8), darkMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0.64, 0.28);
  bike.add(handle);

  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: isNight ? 0xfde047 : 0x000000,
    emissiveIntensity: isNight ? 1.5 : 0,
  });
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), hlMat);
  hl.position.set(0, 0.56, 0.44);
  bike.add(hl);

  bike.userData.partKey = 'road';
  return bike;
}

export default function InteractiveHouse3D({
  specs: externalSpecs,
  onChangeSpec,
  onApplyToValuation,
  mode = 'valuation',
  lang = 'id',
  isNight: externalIsNight,
  onToggleNight,
}) {
  const isHero = mode === 'hero';

  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const houseGroupRef = useRef(null);
  const trafficRef = useRef({ vehicles: [], badge: null });
  const hoveredPartRef = useRef(null);

  const [internalSpecs, setInternalSpecs] = useState({
    luas_tanah: 150,
    luas_bangunan: 140,
    jumlah_lantai: 2,
    kamar_tidur: 4,
    kamar_mandi: 3,
    daya_listrik_va: 3500,
    garasi_mobil: 2,
    lebar_akses_jalan_mobil: 2,
    shm_status: 1,
  });

  const specs = externalSpecs || internalSpecs;
  const updateSpec = (key, val) => {
    if (onChangeSpec) {
      onChangeSpec(key, val);
    } else {
      setInternalSpecs((prev) => ({ ...prev, [key]: val }));
    }
  };

  const [internalIsNight, setInternalIsNight] = useState(false);
  const isNight = externalIsNight !== undefined ? externalIsNight : internalIsNight;
  const toggleNight = () => {
    if (onToggleNight) {
      onToggleNight();
    } else {
      setInternalIsNight((n) => !n);
    }
  };
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedPart, setSelectedPart] = useState('floors');
  const [hoveredPart, setHoveredPart] = useState(null);

  const specsRef = useRef(specs);
  specsRef.current = specs;
  const updateSpecRef = useRef(updateSpec);
  updateSpecRef.current = updateSpec;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Framed generously so the entire self-contained architectural diorama never clips left/right
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    camera.position.set(13.2, 8.6, 15.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 8.5;
    controls.maxDistance = 28;
    controls.target.set(0, 1.5, 0.45);
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.65;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.96);
    ambientLight.name = 'ambientLight';
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xe2e8f0, 0.65);
    hemiLight.name = 'hemiLight';
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    dirLight.name = 'dirLight';
    dirLight.position.set(11, 18, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 45;
    const d = 13;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const houseGroup = new THREE.Group();
    scene.add(houseGroup);
    houseGroupRef.current = houseGroup;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitPart = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(houseGroup.children, true);
      for (const hit of intersects) {
        let obj = hit.object;
        while (obj) {
          if (obj.userData && obj.userData.partKey) {
            return obj.userData.partKey;
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const onPointerMove = (e) => {
      const part = getHitPart(e.clientX, e.clientY);
      if (part !== hoveredPartRef.current) {
        hoveredPartRef.current = part;
        setHoveredPart(part);
        renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
      }
    };

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const part = getHitPart(e.clientX, e.clientY);
      if (part) {
        setSelectedPart(part);
        const cur = specsRef.current;
        if (part === 'floors') {
          updateSpecRef.current('jumlah_lantai', (Number(cur.jumlah_lantai || 1) % 4) + 1);
        } else if (part === 'garage') {
          updateSpecRef.current('garasi_mobil', (Number(cur.garasi_mobil ?? 1) + 1) % 3);
        } else if (part === 'road') {
          updateSpecRef.current('lebar_akses_jalan_mobil', (Number(cur.lebar_akses_jalan_mobil ?? 2) + 1) % 3);
        } else if (part === 'shm') {
          updateSpecRef.current('shm_status', Number(cur.shm_status) === 1 ? 0 : 1);
        } else if (part === 'electricity') {
          const levels = [1300, 2200, 3500, 5500];
          const idx = levels.indexOf(Number(cur.daya_listrik_va));
          updateSpecRef.current('daya_listrik_va', levels[(idx + 1) % levels.length]);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let animId;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smoothly scale vehicles in/out near the rounded road ends so there is zero hard clipping
      trafficRef.current.vehicles.forEach((v) => {
        v.mesh.position.x += v.speed;
        if (v.speed > 0 && v.mesh.position.x > v.bound) v.mesh.position.x = -v.bound;
        if (v.speed < 0 && v.mesh.position.x < -v.bound) v.mesh.position.x = v.bound;

        const distFromEnd = v.bound - Math.abs(v.mesh.position.x);
        const s = Math.max(0.001, Math.min(1.0, distFromEnd / 1.1));
        v.mesh.scale.setScalar(s);
      });

      if (trafficRef.current.badge) {
        trafficRef.current.badge.position.y =
          trafficRef.current.badgeBaseY + Math.sin(elapsed * 2.0) * 0.08;
        trafficRef.current.badge.rotation.y = elapsed * 0.6;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const scene = sceneRef.current;
    const group = houseGroupRef.current;
    if (!scene || !group) return;

    const amb = scene.getObjectByName('ambientLight');
    const dir = scene.getObjectByName('dirLight');
    if (amb && dir) {
      amb.intensity = isNight ? 0.45 : 0.98;
      amb.color.setHex(isNight ? 0xcbd5e1 : 0xffffff);
      dir.intensity = isNight ? 0.65 : 1.45;
      dir.color.setHex(isNight ? 0xe2e8f0 : 0xfffbeb);
    }

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    trafficRef.current.vehicles = [];
    trafficRef.current.badge = null;

    const landArea = Math.max(30, Math.min(800, Number(specs.luas_tanah) || 120));
    const bldgArea = Math.max(20, Math.min(800, Number(specs.luas_bangunan) || 90));
    const floors = Math.max(1, Math.min(5, Number(specs.jumlah_lantai) || 1));
    const bedrooms = Math.max(1, Math.min(12, Number(specs.kamar_tidur) || 3));
    const garageCode = Number(specs.garasi_mobil ?? 1);
    const roadCode = Number(specs.lebar_akses_jalan_mobil ?? 2);
    const shmCode = Number(specs.shm_status ?? 1);
    const elecVa = Number(specs.daya_listrik_va || 2200);

    const plotScale = Math.min(1.38, Math.max(0.76, Math.sqrt(landArea / 135)));
    const plotW = 8.0 * plotScale;
    const plotD = 6.9 * plotScale;

    const footprintPerFloor = bldgArea / floors;
    const bldgScale = Math.min(1.3, Math.max(0.64, Math.sqrt(footprintPerFloor / 85)));
    const houseW = Math.min(plotW - (garageCode > 0 ? 2.4 : 1.2), 4.4 * bldgScale);
    const houseD = Math.min(plotD - 1.9, 4.0 * bldgScale);
    const floorH = 1.42;

    const isHigh = (key) => hoveredPart === key;

    const roadDepth = roadCode === 0 ? 1.2 : roadCode === 1 ? 2.15 : 3.45;
    // Self-contained architectural diorama width — never sticks out to get hard-clipped!
    const roadStraightLen = plotW + 0.6;
    const islandRadius = Math.max(roadStraightLen / 2 + roadDepth / 2 + 0.8, plotD * 0.92);

    // Architectural Studio Pedestal Disc (clean, self-contained circular base)
    const groundDiscMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x1e293b : 0xeef2f6,
      roughness: 1,
      transparent: true,
      opacity: isNight ? 0.55 : 0.7,
    });
    const groundDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(islandRadius, islandRadius + 0.25, 0.08, 64),
      groundDiscMat
    );
    groundDisc.position.set(0, -0.32, 0.85);
    groundDisc.receiveShadow = true;
    group.add(groundDisc);

    // 1. LAND PLOT & GARDEN (`partKey = 'land'`)
    const grassMat = new THREE.MeshStandardMaterial({
      color: isHigh('land') ? 0x65a30d : isNight ? 0x365314 : 0x84cc16,
      roughness: 0.9,
    });
    const plotMesh = new THREE.Mesh(new THREE.BoxGeometry(plotW, 0.28, plotD), grassMat);
    plotMesh.position.set(0, -0.14, -0.45);
    plotMesh.receiveShadow = true;
    plotMesh.userData.partKey = 'land';
    group.add(plotMesh);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x475569 : 0xe2e8f0,
      roughness: 0.7,
    });
    const backFence = new THREE.Mesh(new THREE.BoxGeometry(plotW, 0.7, 0.14), stoneMat);
    backFence.position.set(0, 0.35, -0.45 - plotD / 2 + 0.07);
    backFence.castShadow = true;
    backFence.userData.partKey = 'land';
    group.add(backFence);

    const leftFence = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, plotD), stoneMat);
    leftFence.position.set(-plotW / 2 + 0.07, 0.35, -0.45);
    leftFence.castShadow = true;
    leftFence.userData.partKey = 'land';
    group.add(leftFence);

    const rightFence = leftFence.clone();
    rightFence.position.x = plotW / 2 - 0.07;
    group.add(rightFence);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const foliageMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x166534 : 0x16a34a,
      roughness: 0.78,
    });
    [
      [-plotW / 2 + 0.75, -0.45 - plotD / 2 + 0.85],
      [-plotW / 2 + 0.75, -0.45 + plotD / 2 - 0.85],
    ].forEach(([tx, tz], idx) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.82, 8), trunkMat);
      trunk.position.set(tx, 0.41, tz);
      trunk.castShadow = true;
      trunk.userData.partKey = 'land';
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + idx * 0.08), foliageMat);
      crown.position.set(tx, 1.08, tz);
      crown.castShadow = true;
      crown.userData.partKey = 'land';
      group.add(trunk, crown);
    });

    // 2. ARCHITECTURAL HOUSE FACADE & FLOORS
    const houseX = garageCode > 0 ? -0.85 : 0;
    const houseZ = -0.68;

    const wallMat = new THREE.MeshStandardMaterial({
      color: isHigh('rooms') ? 0xf5f3ff : isNight ? 0xe2e8f0 : 0xffffff,
      roughness: 0.5,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isHigh('floors') ? 0x6d28d9 : 0x475569,
      roughness: 0.45,
      metalness: 0.15,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.6,
    });

    const glowPower = Math.min(1.6, 0.55 + (elecVa / 4400) * 0.9);
    const windowMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0xfef3c7 : 0x93c5fd,
      emissive: isNight ? 0xf59e0b : 0x000000,
      emissiveIntensity: isNight ? glowPower : 0,
      roughness: 0.12,
      metalness: 0.45,
    });

    for (let f = 0; f < floors; f++) {
      const yCenter = f * floorH + floorH / 2;
      const floorBox = new THREE.Mesh(
        new THREE.BoxGeometry(houseW, floorH - 0.06, houseD),
        wallMat
      );
      floorBox.position.set(houseX, yCenter, houseZ);
      floorBox.castShadow = true;
      floorBox.receiveShadow = true;
      floorBox.userData.partKey = f === 0 ? 'rooms' : 'floors';
      group.add(floorBox);

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(houseW + 0.14, 0.09, houseD + 0.14),
        trimMat
      );
      slab.position.set(houseX, (f + 1) * floorH, houseZ);
      slab.userData.partKey = 'floors';
      group.add(slab);

      const winCount = Math.min(4, Math.max(2, Math.ceil(bedrooms / floors)));
      const spacing = (houseW - 0.7) / winCount;
      for (let wIdx = 0; wIdx < winCount; wIdx++) {
        if (f === 0 && wIdx === 0) continue;
        const wx = houseX - houseW / 2 + 0.55 + wIdx * spacing;
        const winMesh = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(0.7, spacing * 0.64), 0.7, 0.08),
          windowMat
        );
        winMesh.position.set(wx, yCenter + 0.05, houseZ + houseD / 2 + 0.02);
        winMesh.userData.partKey = 'rooms';
        group.add(winMesh);
      }

      if (f > 0) {
        const balcD = 0.6;
        const balcBase = new THREE.Mesh(
          new THREE.BoxGeometry(houseW * 0.62, 0.08, balcD),
          stoneMat
        );
        balcBase.position.set(houseX + 0.24, f * floorH + 0.04, houseZ + houseD / 2 + balcD / 2);
        balcBase.userData.partKey = 'floors';
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.45,
          roughness: 0.1,
        });
        const balcGlass = new THREE.Mesh(
          new THREE.BoxGeometry(houseW * 0.62, 0.43, 0.05),
          glassMat
        );
        balcGlass.position.set(houseX + 0.24, f * floorH + 0.27, houseZ + houseD / 2 + balcD);
        balcGlass.userData.partKey = 'floors';
        group.add(balcBase, balcGlass);
      }
    }

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.08, 0.1), woodMat);
    door.position.set(houseX - houseW / 2 + 0.68, 0.54, houseZ + houseD / 2 + 0.02);
    door.userData.partKey = 'rooms';
    group.add(door);

    if (isNight) {
      const porchLight = new THREE.PointLight(0xfbbf24, 1.1, 5.0);
      porchLight.position.set(houseX, 1.3, houseZ + houseD / 2 + 0.8);
      group.add(porchLight);
    }

    // 3. ROOF & SOLAR PANELS
    const roofY = floors * floorH;
    const roofH = 1.1;
    const roofMat = new THREE.MeshStandardMaterial({
      color: isHigh('floors') ? 0x5b21b6 : 0x334155,
      roughness: 0.6,
      metalness: 0.15,
    });
    const roofGeo = new THREE.ConeGeometry(Math.max(houseW, houseD) * 0.78, roofH, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.scale.set(houseW / Math.max(houseW, houseD), 1, houseD / Math.max(houseW, houseD));
    roofMesh.position.set(houseX, roofY + roofH / 2 + 0.04, houseZ);
    roofMesh.castShadow = true;
    roofMesh.userData.partKey = 'floors';
    group.add(roofMesh);

    const solarMat = new THREE.MeshStandardMaterial({
      color: isHigh('electricity') ? 0x2563eb : 0x1e3a8a,
      roughness: 0.2,
      metalness: 0.75,
    });
    if (elecVa >= 3500) {
      const panelCount = elecVa >= 5500 ? 2 : 1;
      for (let p = 0; p < panelCount; p++) {
        const solar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.68), solarMat);
        solar.position.set(houseX - 0.5 + p * 1.05, roofY + roofH * 0.48, houseZ + houseD * 0.22);
        solar.rotation.x = 0.42;
        solar.userData.partKey = 'electricity';
        group.add(solar);
      }
    }

    const meterMat = new THREE.MeshStandardMaterial({
      color: isHigh('electricity') ? 0x6d28d9 : 0x475569,
      roughness: 0.4,
    });
    const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.08), meterMat);
    meterBox.position.set(houseX - houseW / 2 + 0.2, 1.0, houseZ + houseD / 2 + 0.04);
    meterBox.userData.partKey = 'electricity';
    group.add(meterBox);

    // 4. CARPORT & CARS
    if (garageCode > 0) {
      const garW = garageCode >= 2 ? 2.75 : 1.65;
      const garD = 3.1;
      const garX = houseX + houseW / 2 + garW / 2 + 0.05;
      const garZ = houseZ + 0.35;

      const driveMat = new THREE.MeshStandardMaterial({
        color: isHigh('garage') ? 0x94a3b8 : 0xcbd5e1,
        roughness: 0.8,
      });
      const driveway = new THREE.Mesh(new THREE.BoxGeometry(garW, 0.05, plotD * 0.78), driveMat);
      driveway.position.set(garX, 0.025, 0.05);
      driveway.receiveShadow = true;
      driveway.userData.partKey = 'garage';
      group.add(driveway);

      const canopyMat = new THREE.MeshStandardMaterial({
        color: isHigh('garage') ? 0x5b21b6 : 0x334155,
        roughness: 0.45,
        metalness: 0.25,
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(garW + 0.18, 0.09, garD), canopyMat);
      canopy.position.set(garX, 1.3, garZ);
      canopy.castShadow = true;
      canopy.userData.partKey = 'garage';
      group.add(canopy);

      const pillarGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.3, 10);
      [
        [garX + garW / 2 - 0.05, garZ + garD / 2 - 0.15],
        [garX + garW / 2 - 0.05, garZ - garD / 2 + 0.15],
      ].forEach(([px, pz]) => {
        const pil = new THREE.Mesh(pillarGeo, stoneMat);
        pil.position.set(px, 0.65, pz);
        pil.userData.partKey = 'garage';
        group.add(pil);
      });

      const car1 = createCarMesh(0x1e3a8a, isNight, 'garage');
      car1.position.set(garageCode >= 2 ? garX - 0.65 : garX, 0.04, garZ + 0.18);
      group.add(car1);

      if (garageCode >= 2) {
        const car2 = createCarMesh(0xf8fafc, isNight, 'garage');
        car2.position.set(garX + 0.65, 0.04, garZ + 0.18);
        group.add(car2);
      }
    }

    // 5. SHM PILLAR EMBLEM
    const gatePillarX = -plotW / 2 + 0.9;
    const gatePillarZ = -0.45 + plotD / 2;
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.05, 0.4), stoneMat);
    gatePillar.position.set(gatePillarX, 0.52, gatePillarZ);
    gatePillar.castShadow = true;
    gatePillar.userData.partKey = 'shm';
    group.add(gatePillar);

    const badgeColor = shmCode === 1 ? 0x059669 : 0xd97706;
    const badgeMat = new THREE.MeshStandardMaterial({
      color: badgeColor,
      roughness: 0.25,
      metalness: 0.4,
    });
    const badgeOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), badgeMat);
    badgeOcta.position.set(gatePillarX, 1.45, gatePillarZ);
    badgeOcta.userData.partKey = 'shm';
    group.add(badgeOcta);
    trafficRef.current.badge = badgeOcta;
    trafficRef.current.badgeBaseY = 1.45;

    // 6. ROUNDED SELF-CONTAINED FRONT STREET (ZERO LEFT/RIGHT CLIPPING!)
    const roadZ = -0.45 + plotD / 2 + roadDepth / 2 + 0.24;
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: isHigh('road') ? 0x475569 : 0x334155,
      roughness: 0.92,
    });

    const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(roadStraightLen, 0.14, roadDepth), asphaltMat);
    roadMesh.position.set(0, -0.06, roadZ);
    roadMesh.receiveShadow = true;
    roadMesh.userData.partKey = 'road';
    group.add(roadMesh);

    // Smooth rounded end-caps on both sides of the street segment so it looks like a polished architectural model!
    const capGeo = new THREE.CylinderGeometry(roadDepth / 2, roadDepth / 2, 0.14, 28);
    const leftCap = new THREE.Mesh(capGeo, asphaltMat);
    leftCap.position.set(-roadStraightLen / 2, -0.06, roadZ);
    leftCap.receiveShadow = true;
    leftCap.userData.partKey = 'road';
    const rightCap = leftCap.clone();
    rightCap.position.x = roadStraightLen / 2;
    rightCap.userData.partKey = 'road';
    group.add(leftCap, rightCap);

    // Clean sidewalk curb matching plot width
    const curb = new THREE.Mesh(new THREE.BoxGeometry(roadStraightLen, 0.18, 0.24), stoneMat);
    curb.position.set(0, -0.02, -0.45 + plotD / 2 + 0.12);
    curb.userData.partKey = 'road';
    group.add(curb);

    if (roadCode === 2) {
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
      for (let lx = -roadStraightLen / 2 + 0.7; lx <= roadStraightLen / 2 - 0.7; lx += 1.5) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.02, 0.08), lineMat);
        dash.position.set(lx, 0.02, roadZ);
        dash.userData.partKey = 'road';
        group.add(dash);
      }
    }

    const bound = roadStraightLen / 2 + roadDepth * 0.25;
    if (roadCode === 0) {
      const bike = createMotorbikeMesh(isNight);
      bike.rotation.y = Math.PI / 2;
      bike.position.set(-1.5, 0.02, roadZ);
      group.add(bike);
      trafficRef.current.vehicles.push({ mesh: bike, speed: 0.042, bound });
    } else if (roadCode === 1) {
      const passCar = createCarMesh(0x475569, isNight, 'road');
      passCar.rotation.y = Math.PI / 2;
      passCar.position.set(-2, 0.02, roadZ);
      group.add(passCar);
      trafficRef.current.vehicles.push({ mesh: passCar, speed: 0.04, bound });
    } else {
      const passCar1 = createCarMesh(0x334155, isNight, 'road');
      passCar1.rotation.y = Math.PI / 2;
      passCar1.position.set(-2.2, 0.02, roadZ - 0.78);
      group.add(passCar1);

      const passCar2 = createCarMesh(0x94a3b8, isNight, 'road');
      passCar2.rotation.y = -Math.PI / 2;
      passCar2.position.set(2.2, 0.02, roadZ + 0.78);
      group.add(passCar2);

      trafficRef.current.vehicles.push(
        { mesh: passCar1, speed: 0.042, bound },
        { mesh: passCar2, speed: -0.038, bound }
      );
    }
  }, [specs, isNight, hoveredPart]);

  const focusCameraView = (preset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setAutoRotate(preset === 'orbit');
    if (preset === 'front') {
      cam.position.set(0, 4.6, 16.2);
      ctrl.target.set(0, 1.6, 0);
    } else if (preset === 'top') {
      cam.position.set(0.5, 17.5, 7.2);
      ctrl.target.set(0, 0.5, 0.5);
    } else if (preset === 'road') {
      cam.position.set(9.5, 3.6, 12.8);
      ctrl.target.set(0.3, 1.0, 2.0);
    } else {
      cam.position.set(13.2, 8.6, 15.6);
      ctrl.target.set(0, 1.5, 0.45);
    }
    ctrl.update();
  };

  const activePartKey = hoveredPart || selectedPart || 'floors';
  const activeMeta = PART_INFO[activePartKey] || PART_INFO.floors;

  const quickControls = [
    {
      key: 'floors',
      icon: Layers,
      label: lang === 'en' ? 'Floors' : 'Lantai',
      value: `${specs.jumlah_lantai} Lantai`,
      onClick: () => {
        setSelectedPart('floors');
        updateSpec('jumlah_lantai', (Number(specs.jumlah_lantai || 1) % 4) + 1);
      },
    },
    {
      key: 'land',
      icon: Home,
      label: lang === 'en' ? 'Land' : 'Tanah',
      value: `${specs.luas_tanah} m²`,
      onClick: () => {
        setSelectedPart('land');
        const presets = [72, 120, 150, 200, 300];
        updateSpec('luas_tanah', presets[(presets.indexOf(Number(specs.luas_tanah)) + 1) % presets.length]);
      },
    },
    {
      key: 'rooms',
      icon: Bed,
      label: lang === 'en' ? 'Rooms' : 'Kamar',
      value: `${specs.kamar_tidur} KT`,
      onClick: () => {
        setSelectedPart('rooms');
        updateSpec('kamar_tidur', (Number(specs.kamar_tidur || 2) % 6) + 1);
      },
    },
    {
      key: 'garage',
      icon: Car,
      label: lang === 'en' ? 'Garage' : 'Garasi',
      value:
        Number(specs.garasi_mobil) === 0
          ? 'Tanpa'
          : Number(specs.garasi_mobil) === 1
          ? '1 Mobil'
          : '2+ Mobil',
      onClick: () => {
        setSelectedPart('garage');
        updateSpec('garasi_mobil', (Number(specs.garasi_mobil ?? 1) + 1) % 3);
      },
    },
    {
      key: 'road',
      icon: Route,
      label: lang === 'en' ? 'Street' : 'Jalan',
      value:
        Number(specs.lebar_akses_jalan_mobil) === 0
          ? 'Gang Motor'
          : Number(specs.lebar_akses_jalan_mobil) === 1
          ? '1 Mobil'
          : '2 Mobil',
      onClick: () => {
        setSelectedPart('road');
        updateSpec('lebar_akses_jalan_mobil', (Number(specs.lebar_akses_jalan_mobil ?? 2) + 1) % 3);
      },
    },
    {
      key: 'electricity',
      icon: Zap,
      label: lang === 'en' ? 'Power' : 'Listrik',
      value: `${specs.daya_listrik_va} VA`,
      onClick: () => {
        setSelectedPart('electricity');
        const levels = [1300, 2200, 3500, 5500];
        updateSpec('daya_listrik_va', levels[(levels.indexOf(Number(specs.daya_listrik_va)) + 1) % levels.length]);
      },
    },
  ];

  // HERO MODE: Completely frameless, transparent 3D showcase seamlessly blended into the page (no buttons/cards)
  if (isHero) {
    return (
      <div className="relative w-full select-none bg-transparent">
        <div ref={mountRef} className="w-full h-[400px] sm:h-[480px] lg:h-[540px]" />
      </div>
    );
  }

  // VALUATION STUDIO MODE
  return (
    <div
      className={`relative rounded-3xl overflow-hidden border transition-colors duration-300 shadow-2xs ${
        isNight ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200/90 text-slate-900'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b ${
          isNight ? 'border-slate-800 bg-slate-900/80' : 'border-slate-100 bg-slate-50/70'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            Visualisasi Rumah 3D
          </span>
          <span className={`hidden sm:inline text-xs ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
            • {lang === 'en' ? 'Click parts of the house or use the form below' : 'Klik bagian rumah atau ubah angka pada formulir'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'orbit', label: 'Orbit' },
            { id: 'front', label: lang === 'en' ? 'Front' : 'Depan' },
            { id: 'road', label: lang === 'en' ? 'Street' : 'Jalan' },
            { id: 'top', label: lang === 'en' ? 'Plot' : 'Kavling' },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => focusCameraView(v.id)}
              className={`hidden md:inline-flex px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                isNight
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-violet-700'
              }`}
            >
              {v.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
              autoRotate
                ? 'bg-slate-900 border-slate-900 text-white'
                : isNight
                ? 'bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} />
            <span>360°</span>
          </button>

          <button
            type="button"
            onClick={toggleNight}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
              isNight
                ? 'bg-slate-800 border-slate-700 text-slate-200'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isNight ? <Moon className="w-3 h-3 text-indigo-400" /> : <Sun className="w-3 h-3 text-amber-500" />}
            <span>{isNight ? (lang === 'en' ? 'Night' : 'Malam') : (lang === 'en' ? 'Day' : 'Siang')}</span>
          </button>
        </div>
      </div>

      <div
        className={`relative ${
          isNight ? 'bg-slate-900' : 'bg-gradient-to-b from-slate-50/70 via-white to-slate-50/40'
        }`}
      >
        <div ref={mountRef} className="w-full h-[320px] sm:h-[360px]" />

        <div className="absolute top-3 right-3 pointer-events-none">
          <div
            className={`px-3 py-1 rounded-lg border text-[11px] font-mono ${
              isNight
                ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                : 'bg-white/90 border-slate-200 text-slate-700 shadow-2xs'
            }`}
          >
            LT <b>{specs.luas_tanah}m²</b> • LB <b>{specs.luas_bangunan}m²</b> • <b>{specs.jumlah_lantai} Lt</b>
          </div>
        </div>
      </div>

      <div
        className={`px-5 py-3 border-t grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px] ${
          isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/70 border-slate-100'
        }`}
      >
        {quickControls.map((ctrl) => {
          const Icon = ctrl.icon;
          const isAct = activePartKey === ctrl.key;
          return (
            <button
              key={ctrl.key}
              type="button"
              onClick={ctrl.onClick}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                isAct
                  ? isNight
                    ? 'bg-violet-900/40 border-violet-500 text-white'
                    : 'bg-white border-violet-500 text-slate-900 shadow-2xs'
                  : isNight
                  ? 'bg-slate-800/60 border-slate-700 text-slate-300'
                  : 'bg-white border-slate-200/80 text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                <Icon className={`w-3 h-3 ${isAct ? 'text-violet-700' : ''}`} />
                <span>{ctrl.label}</span>
              </div>
              <div className="font-bold mt-0.5 truncate">{ctrl.value}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
