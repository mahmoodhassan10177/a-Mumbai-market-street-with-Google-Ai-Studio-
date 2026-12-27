import * as THREE from 'three';
import { createBuildingFacade } from './parts/buildings';
import {
  createDetailedPigeon,
  createDetailedPerson,
  createDetailedZebuCow,
  type CowRig,
  type PersonRig,
  type PigeonRig,
} from './parts/peopleAndAnimals';
import { buildRoadAndSidewalks, createRealisticTree } from './parts/roadAndTrees';
import { createParkedBicycle, createRichMarketStall } from './parts/shopsAndStalls';
import { createTrafficVehicleModel, type TrafficKind, type TrafficRig } from './parts/traffic';
import type { TextureLibrary } from './textures';
import { createFogTruckSystem, type FogTruckSystem } from './weather/fogSystem';
import { createRainSystem, type RainSystem } from './weather/rainSystem';

export const STREET_LENGTH = 600;
export const ROAD_HALF_WIDTH = 5.4;

export interface StaticObstacle {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface WalkerEntity {
  rig: PersonRig;
  mode: 'sidewalk' | 'cross' | 'vendor';
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  minZ: number;
  maxZ: number;
}

export interface CowEntity {
  rig: CowRig;
  x: number;
  z: number;
  walkDir: 1 | -1;
  walking: boolean;
  speed: number;
  mooCooldown: number;
}

export interface BazaarWorld {
  skyDome: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  dustPoints: THREE.Points;
  cinemaShafts: THREE.Group;
  lampBulbMat: THREE.MeshStandardMaterial;
  lampHalos: THREE.Group;
  lampHaloMat: THREE.MeshBasicMaterial;
  shopInteriorMats: THREE.MeshStandardMaterial[];
  shopBoardMats: THREE.MeshStandardMaterial[];
  rainSystem: RainSystem;
  fogTrucks: FogTruckSystem;
  obstacles: StaticObstacle[];
  walkers: WalkerEntity[];
  cows: CowEntity[];
  pigeons: PigeonRig[];
  traffic: TrafficRig[];
  marigoldStrings: THREE.Group[];
  dispose: () => void;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createGoldenHourSky(): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const skyGeo = new THREE.SphereGeometry(880, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.22, 0.145, -0.96).normalize() },
      uZenith: { value: new THREE.Color(0.11, 0.17, 0.36) },
      uMidSky: { value: new THREE.Color(0.58, 0.38, 0.34) },
      uHorizon: { value: new THREE.Color(0.88, 0.56, 0.31) },
      uCloudColor: { value: new THREE.Color(0.86, 0.52, 0.3) },
      uCloudStrength: { value: 0.2 },
      uSunGlowColor: { value: new THREE.Color(0.95, 0.62, 0.26) },
      uSunDiscColor: { value: new THREE.Color(1.0, 0.88, 0.62) },
      uSunPower: { value: 14.0 },
      uSunGlowStrength: { value: 0.52 },
      uSunDiscStrength: { value: 1.1 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uCloudColor;
      uniform float uCloudStrength;
      uniform vec3 uSunGlowColor;
      uniform vec3 uSunDiscColor;
      uniform float uSunPower;
      uniform float uSunGlowStrength;
      uniform float uSunDiscStrength;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.24, 0.86, h));

        // Soft wispy cloud bands
        float band = sin(d.x * 16.0 + d.z * 7.0) * sin(d.z * 11.0 - d.x * 4.0);
        float cloudMask = smoothstep(0.07, 0.2, h) * (1.0 - smoothstep(0.26, 0.58, h));
        col += uCloudColor * max(0.0, band) * cloudMask * uCloudStrength;

        // Focused solar glow & crisp disc ahead down the street
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunGlowColor * pow(sunAmt, uSunPower) * uSunGlowStrength;
        col += uSunDiscColor * smoothstep(0.9965, 0.999, sunAmt) * uSunDiscStrength;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(skyGeo, skyMat), mat: skyMat };
}

function createArch(
  textures: TextureLibrary,
  bannerTex: THREE.CanvasTexture,
  z: number
): THREE.Group {
  const arch = new THREE.Group();
  arch.position.set(0, 0, z);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.plasterPainted,
    color: 0xd9b88c,
    roughness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c2d19, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.36, metalness: 0.58 });

  for (const sx of [-6.4, 6.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 7.2, 1.18), stoneMat);
    pillar.position.set(sx, 3.6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    arch.add(pillar);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.88, 1.48), trimMat);
    base.position.set(sx, 0.44, 0);
    arch.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 1.5), trimMat);
    cap.position.set(sx, 7.1, 0);
    arch.add(cap);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8), goldMat);
    finial.scale.set(1, 0.78, 1);
    finial.position.set(sx, 7.64, 0);
    arch.add(finial);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), goldMat);
    spire.position.set(sx, 8.18, 0);
    arch.add(spire);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.9, 1.85, 1.02), stoneMat);
  beam.position.set(0, 6.65, 0);
  beam.castShadow = true;
  arch.add(beam);

  const beamCap = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.3, 1.3), trimMat);
  beamCap.position.set(0, 7.65, 0);
  arch.add(beamCap);

  const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.62 });
  const bannerF = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.05), bannerMat);
  bannerF.position.set(0, 6.65, 0.54);
  arch.add(bannerF);

  const bannerB = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.05), bannerMat);
  bannerB.position.set(0, 6.65, -0.54);
  bannerB.rotation.y = Math.PI;
  arch.add(bannerB);

  return arch;
}

function createMarigoldString(x1: number, y1: number, x2: number, y2: number, z: number, sag: number): THREE.Group {
  const g = new THREE.Group();
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x1, y1, z),
    new THREE.Vector3((x1 + x2) * 0.5, (y1 + y2) * 0.5 - sag, z),
    new THREE.Vector3(x2, y2, z),
  ]);
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(c, 16, 0.018, 4, false),
    new THREE.MeshBasicMaterial({ color: 0x3b2a19 })
  );
  g.add(rope);

  const fOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  const fYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
  const fRed = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.8 });
  const flagGeo = new THREE.ConeGeometry(0.16, 0.34, 3);
  for (let i = 1; i < 22; i++) {
    const p = c.getPoint(i / 22);
    const flag = new THREE.Mesh(flagGeo, i % 3 === 0 ? fYellow : i % 3 === 1 ? fOrange : fRed);
    flag.position.set(p.x, p.y - 0.16, p.z);
    flag.rotation.z = Math.PI;
    g.add(flag);
  }
  return g;
}

function createCinemaSunShafts(textures: TextureLibrary): THREE.Group {
  const group = new THREE.Group();
  const shaftMat = new THREE.MeshBasicMaterial({
    map: textures.sunShaft,
    color: 0xffd07a,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (let z = -34; z >= -540; z -= 72) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 24), shaftMat);
    shaft.position.set(-4.0, 7.6, z);
    shaft.rotation.set(0.18, 0.32, -0.58);
    group.add(shaft);
  }
  group.visible = false;
  return group;
}

export function buildBazaarWorld(
  scene: THREE.Scene,
  textures: TextureLibrary
): BazaarWorld {
  const rng = seededRandom(20261226);
  const obstacles: StaticObstacle[] = [];
  const walkers: WalkerEntity[] = [];
  const cows: CowEntity[] = [];
  const pigeons: PigeonRig[] = [];
  const traffic: TrafficRig[] = [];
  const marigoldStrings: THREE.Group[] = [];

  // 1. Weather-driven Sky Dome (SUN golden hour / FOG 7AM pale mist / RAIN 8:30PM night)
  const { mesh: skyDome, mat: skyMat } = createGoldenHourSky();
  scene.add(skyDome);

  // 2. Road, curbs, manholes, storm drains, reflective puddles & sidewalks (Agent 4)
  const crossingZs = buildRoadAndSidewalks(scene, textures, ROAD_HALF_WIDTH, STREET_LENGTH);

  // 3. Start & Finish Heritage Arches
  scene.add(createArch(textures, textures.roadBannerStart, -6));
  scene.add(createArch(textures, textures.roadBannerFinish, -STREET_LENGTH));

  const finLine = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xf5c342, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  finLine.rotation.x = -Math.PI / 2;
  finLine.position.set(0, 0.018, -STREET_LENGTH);
  scene.add(finLine);

  // 4. Contiguous Mumbai Chawl & Market Buildings (Agent 3)
  const shopInteriorMats: THREE.MeshStandardMaterial[] = [];
  const shopBoardMats: THREE.MeshStandardMaterial[] = [];
  let shopCounter = 0;
  for (const side of [-1, 1] as const) {
    let z = 36;
    while (z > -650) {
      const bWidth = 8.4 + rng() * 3.8;
      const bDepth = 9.5 + rng() * 4.5;
      const floors = 2 + Math.floor(rng() * 3);
      const bldg = createBuildingFacade(textures, {
        width: bWidth - 0.12,
        depth: bDepth,
        floors,
        shopIdx: shopCounter++,
        side,
        seed: 5000 + shopCounter * 97 + (side > 0 ? 11 : 0),
      });
      bldg.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mesh.userData.isShopBoard) {
            shopBoardMats.push(mat);
          } else if (mat.emissiveMap) {
            shopInteriorMats.push(mat);
          }
        }
      });
      bldg.position.set(side * 9.0, 0, z - bWidth * 0.5);
      scene.add(bldg);
      z -= bWidth;
    }
  }

  // Distant atmospheric Mumbai skyline towers past the 600m finish arch
  const farMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3e, roughness: 0.95 });
  for (let i = 0; i < 16; i++) {
    const h = 16 + rng() * 28;
    const w = 10 + rng() * 14;
    const bx = (i - 7.5) * 15 + (rng() - 0.5) * 5;
    const bz = -665 - rng() * 48;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), farMat);
    tower.position.set(bx, h * 0.5, bz);
    scene.add(tower);
  }

  // 5. Utility Poles, Warm Streetlamps, Catenary Wires & Marigold Torans
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.65, metalness: 0.62 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1a1613, transparent: true, opacity: 0.88 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
  });

  const poleZs: number[] = [];
  const lampHalos = new THREE.Group();
  lampHalos.visible = false;
  const haloTex = textures.dustMote;
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    color: 0xffa842,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  scene.add(lampHalos);

  for (let pz = 8; pz >= -608; pz -= 28) {
    poleZs.push(pz);
    for (const side of [-1, 1]) {
      const px = side * 5.85;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.115, 7.6, 8), poleMat);
      pole.position.set(px, 3.8, pz);
      scene.add(pole);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat);
      cross.position.set(px - side * 0.1, 7.1, pz);
      scene.add(cross);
      const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleMat);
      lampArm.rotation.z = side * 1.15;
      lampArm.position.set(px - side * 0.65, 6.25, pz);
      scene.add(lampArm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lampBulbMat);
      bulb.position.set(px - side * 1.25, 5.9, pz);
      scene.add(bulb);

      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), lampHaloMat);
      halo.position.set(px - side * 1.25, 5.9, pz);
      lampHalos.add(halo);
    }

    if (rng() > 0.12) {
      const wireCount = 2 + Math.floor(rng() * 3);
      for (let w = 0; w < wireCount; w++) {
        const yOff = 6.75 + rng() * 0.95;
        const zEnd = pz - (rng() > 0.5 ? 28 : 0) + (rng() - 0.5) * 4;
        const sag = 0.55 + rng() * 0.95;
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          pts.push(
            new THREE.Vector3(
              THREE.MathUtils.lerp(-5.85, 5.85, t),
              yOff - Math.sin(t * Math.PI) * sag,
              THREE.MathUtils.lerp(pz, zEnd, t)
            )
          );
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
      }
    }

    if (Math.abs(pz) % 56 === 0 && pz <= -28 && pz >= -570) {
      const mStr = createMarigoldString(-8.6, 5.4, 8.6, 5.4, pz, 0.95);
      scene.add(mStr);
      marigoldStrings.push(mStr);
    }
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < poleZs.length - 1; i++) {
      for (const strand of [0, 1]) {
        const x = side * (5.65 + strand * 0.35);
        const y = 7.05 + strand * 0.25;
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push(
            new THREE.Vector3(
              x,
              y - Math.sin(t * Math.PI) * (0.45 + strand * 0.2),
              THREE.MathUtils.lerp(poleZs[i], poleZs[i + 1], t)
            )
          );
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
      }
    }
  }

  // 6. Rich Mumbai Market Stalls (Thelas), Vendors & Parked Bicycles (Agent 5)
  let stallCount = 0;
  for (let z = -22; z >= -572; z -= 21 + rng() * 14) {
    const side: -1 | 1 = rng() > 0.5 ? 1 : -1;
    if (crossingZs.some((cz) => Math.abs(cz - z) < 5.5)) continue;
    const sx = side * 4.55;
    const stall = createRichMarketStall(textures, 100 + stallCount++);
    stall.position.set(sx, 0, z);
    stall.rotation.y = side === -1 ? 0 : Math.PI;
    scene.add(stall);
    obstacles.push({ x: sx, z, rx: 0.9, rz: 1.25 });

    const vendor = createDetailedPerson(Math.floor(rng() * 9999), { isVendor: true });
    vendor.root.position.set(sx + side * 1.15, 0.15, z);
    vendor.root.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(vendor.root);
    walkers.push({
      rig: vendor,
      mode: 'vendor',
      x: vendor.root.position.x,
      z,
      dir: 1,
      speed: 0,
      minZ: z,
      maxZ: z,
    });

    if (stallCount % 3 === 0) {
      const bike = createParkedBicycle();
      bike.position.set(side * 6.05, 0.15, z + 3.2);
      bike.rotation.y = side * 0.25;
      scene.add(bike);
    }
  }

  // 7. Gnarled Banyan, Neem & Gulmohar Trees (Agent 4)
  const treeSpots: { x: number; z: number; kind: 'neem' | 'banyan' | 'gulmohar' }[] = [
    { x: -7.1, z: -2, kind: 'gulmohar' },
    { x: 7.2, z: -12, kind: 'neem' },
    { x: -7.0, z: -72, kind: 'neem' },
    { x: 7.1, z: -132, kind: 'banyan' },
    { x: -7.2, z: -205, kind: 'gulmohar' },
    { x: 7.0, z: -268, kind: 'neem' },
    { x: -7.1, z: -348, kind: 'banyan' },
    { x: 7.2, z: -412, kind: 'gulmohar' },
    { x: -7.1, z: -492, kind: 'neem' },
    { x: 7.0, z: -552, kind: 'gulmohar' },
    { x: -7.4, z: -608, kind: 'gulmohar' },
    { x: 7.4, z: -610, kind: 'gulmohar' },
    { x: -3.8, z: -626, kind: 'banyan' },
    { x: 4.2, z: -632, kind: 'neem' },
  ];
  treeSpots.forEach((sp, idx) => {
    const tree = createRealisticTree(textures, sp.kind, 300 + idx * 59);
    tree.position.set(sp.x, 0.14, sp.z);
    scene.add(tree);
  });

  // 8. Pedestrians & Vendors (Agent 7)
  for (let i = 0; i < 40; i++) {
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const isCrosser = i < 4;
    const rig = createDetailedPerson(8000 + i * 131);
    if (isCrosser) {
      const cz = crossingZs[i + 1] ?? -145;
      const startX = i % 2 === 0 ? -4.8 : 4.8;
      rig.root.position.set(startX, 0, cz);
      rig.root.rotation.y = startX < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(rig.root);
      walkers.push({
        rig,
        mode: 'cross',
        x: startX,
        z: cz,
        dir: startX < 0 ? 1 : -1,
        speed: 1.05 + rng() * 0.4,
        minZ: cz,
        maxZ: cz,
      });
    } else {
      const wx = side * (6.7 + rng() * 1.15);
      const wz = -10 - rng() * 575;
      const dir: 1 | -1 = rng() > 0.5 ? 1 : -1;
      rig.root.position.set(wx, 0.15, wz);
      rig.root.rotation.y = dir > 0 ? 0 : Math.PI;
      scene.add(rig.root);
      walkers.push({
        rig,
        mode: 'sidewalk',
        x: wx,
        z: wz,
        dir,
        speed: 1.1 + rng() * 0.65,
        minZ: -595,
        maxZ: 12,
      });
    }
  }

  // 9. Sacred Indian Zebu Cows (Agent 7)
  const cowSpecs = [
    { x: -1.4, z: -255, walking: true, coat: 0xcab494 },
    { x: 3.1, z: -458, walking: false, coat: 0xb79c7b },
  ];
  for (const spec of cowSpecs) {
    const rig = createDetailedZebuCow(textures, spec.coat);
    rig.root.position.set(spec.x, 0, spec.z);
    rig.root.rotation.y = spec.walking ? Math.PI * 0.52 : -Math.PI * 0.32;
    scene.add(rig.root);
    cows.push({
      rig,
      x: spec.x,
      z: spec.z,
      walkDir: 1,
      walking: spec.walking,
      speed: spec.walking ? 0.55 : 0,
      mooCooldown: 0,
    });
  }

  // 10. 6 Flocks of Blue-Grey Pigeons pecking right ahead on the sunlit street (Agent 7)
  const flockCenters: [number, number][] = [
    [0.6, -34],
    [-1.2, -112],
    [1.1, -196],
    [-0.9, -328],
    [0.8, -424],
    [-0.5, -520],
  ];
  flockCenters.forEach(([fx, fz], flockId) => {
    const count = 8 + (flockId % 3);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = 0.4 + rng() * 2.2;
      const home = new THREE.Vector3(
        THREE.MathUtils.clamp(fx + Math.cos(a) * r, -3.5, 3.5),
        0,
        fz + Math.sin(a) * r * 1.4
      );
      const pigeon = createDetailedPigeon(home, flockId);
      pigeon.root.rotation.y = rng() * Math.PI * 2;
      scene.add(pigeon.root);
      pigeons.push(pigeon);
    }
  });

  // 11. Diverse Mumbai Traffic: Red Bus, Painted Goods Truck, Kaali-Peeli Taxis, Bikes, Scooters & Autos (Agent 6)
  const trafficSpecs: { kind: TrafficKind; laneX: number; z: number; dir: 1 | -1; speed: number }[] = [
    { kind: 'auto', laneX: 2.2, z: -64, dir: -1, speed: 5.5 },
    { kind: 'bike', laneX: -2.4, z: -98, dir: 1, speed: 7.8 },
    { kind: 'bus', laneX: -2.35, z: -156, dir: 1, speed: 5.2 },
    { kind: 'scooter', laneX: 2.6, z: -195, dir: -1, speed: 7.2 },
    { kind: 'truck', laneX: 2.3, z: -292, dir: -1, speed: 4.8 },
    { kind: 'taxi', laneX: -2.4, z: -348, dir: 1, speed: 6.6 },
    { kind: 'auto', laneX: 2.1, z: -405, dir: -1, speed: 5.2 },
    { kind: 'bike', laneX: -2.5, z: -470, dir: 1, speed: 8.2 },
    { kind: 'taxi', laneX: 2.35, z: -518, dir: -1, speed: 6.4 },
    { kind: 'bus', laneX: -2.35, z: -568, dir: 1, speed: 5.0 },
  ];
  trafficSpecs.forEach((spec, i) => {
    const veh = createTrafficVehicleModel(textures, spec.kind, 400 + i * 29);
    veh.laneX = spec.laneX;
    veh.z = spec.z;
    veh.dir = spec.dir;
    veh.speed = spec.speed;
    veh.root.position.set(spec.laneX, 0, spec.z);
    veh.root.rotation.y = spec.dir === 1 ? Math.PI : 0;
    scene.add(veh.root);
    traffic.push(veh);
  });

  // 12. Floating Golden Dust Motes & Cinema-mode diagonal sun shafts
  const moteCount = 300;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rng() - 0.5) * 18;
    motePos[i * 3 + 1] = 0.6 + rng() * 8.5;
    motePos[i * 3 + 2] = (rng() - 0.5) * 58;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const dustPoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: textures.dustMote,
      color: 0xffd896,
      size: 0.28,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(dustPoints);

  const cinemaShafts = createCinemaSunShafts(textures);
  scene.add(cinemaShafts);

  // 13. Pre-built Fog Trucks & Rain System (zero-freeze instant switching!)
  const fogTrucks = createFogTruckSystem(textures);
  scene.add(fogTrucks.group);

  const rainSystem = createRainSystem(ROAD_HALF_WIDTH, STREET_LENGTH);
  scene.add(rainSystem.group);

  return {
    skyDome,
    skyMat,
    dustPoints,
    cinemaShafts,
    lampBulbMat,
    lampHalos,
    lampHaloMat,
    shopInteriorMats,
    shopBoardMats,
    rainSystem,
    fogTrucks,
    obstacles,
    walkers,
    cows,
    pigeons,
    traffic,
    marigoldStrings,
    dispose: () => {
      rainSystem.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
    },
  };
}
