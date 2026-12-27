import * as THREE from 'three';
import {
  createMarketStall,
  createPigeon,
  createPerson,
  createShopBuilding,
  createTrafficVehicle,
  createTree,
  createZebuCow,
  type CowRig,
  type PersonRig,
  type PigeonRig,
  type TrafficRig,
} from './models';
import type { TextureLibrary } from './textures';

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
  baseX: number;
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
  dustPoints: THREE.Points;
  obstacles: StaticObstacle[];
  walkers: WalkerEntity[];
  cows: CowEntity[];
  pigeons: PigeonRig[];
  traffic: TrafficRig[];
  streetLampGlows: THREE.Mesh[];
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

function createGoldenHourSky(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(880, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.18, 0.145, -0.97).normalize() },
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
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Mumbai golden-hour sky gradient: dusty indigo zenith -> peach coral -> molten gold horizon
        vec3 zenith = vec3(0.16, 0.21, 0.40);
        vec3 midSky = vec3(0.76, 0.43, 0.34);
        vec3 horizon = vec3(0.98, 0.67, 0.36);

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, h));
        col = mix(col, zenith, smoothstep(0.22, 0.85, h));

        // Warm golden sun halo & soft disc down the street (-Z)
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += vec3(1.0, 0.72, 0.32) * pow(sunAmt, 10.0) * 0.65;
        col += vec3(1.0, 0.90, 0.62) * smoothstep(0.9945, 0.9985, sunAmt) * 1.4;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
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
    color: 0xd6b485,
    roughness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d19,
    roughness: 0.78,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6a825,
    roughness: 0.38,
    metalness: 0.55,
  });

  for (const sx of [-6.4, 6.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.2, 1.15), stoneMat);
    pillar.position.set(sx, 3.6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    arch.add(pillar);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.85, 1.42), trimMat);
    base.position.set(sx, 0.425, 0);
    arch.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 1.48), trimMat);
    cap.position.set(sx, 7.1, 0);
    arch.add(cap);

    // Ornamental lotus dome finial atop each pillar
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), goldMat);
    finial.scale.set(1, 0.78, 1);
    finial.position.set(sx, 7.62, 0);
    arch.add(finial);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), goldMat);
    spire.position.set(sx, 8.15, 0);
    arch.add(spire);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.9, 1.75, 0.96), stoneMat);
  beam.position.set(0, 6.65, 0);
  beam.castShadow = true;
  arch.add(beam);

  const beamCap = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.28, 1.25), trimMat);
  beamCap.position.set(0, 7.62, 0);
  arch.add(beamCap);

  // Double-sided painted Hindi banner
  const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.6 });
  const bannerF = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.05), bannerMat);
  bannerF.position.set(0, 6.65, 0.52);
  arch.add(bannerF);

  const bannerB = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.05), bannerMat);
  bannerB.position.set(0, 6.65, -0.52);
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
    new THREE.MeshBasicMaterial({ color: 0x3f2e1d })
  );
  g.add(rope);

  const fOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  const fYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
  const fRed = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.8 });

  const flagGeo = new THREE.ConeGeometry(0.16, 0.34, 3);
  const count = 22;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const p = c.getPoint(t);
    const mat = i % 3 === 0 ? fYellow : i % 3 === 1 ? fOrange : fRed;
    const flag = new THREE.Mesh(flagGeo, mat);
    flag.position.set(p.x, p.y - 0.16, p.z);
    flag.rotation.z = Math.PI;
    g.add(flag);
  }
  return g;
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
  const streetLampGlows: THREE.Mesh[] = [];
  const marigoldStrings: THREE.Group[] = [];

  // 1. Golden Hour Sky Dome
  const skyDome = createGoldenHourSky();
  scene.add(skyDome);

  // 2. Extended Ground Apron (no void edges!)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 920),
    new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -0.06, -300);
  scene.add(outerGround);

  // 3. Main 600m Asphalt Roadbed (real CC0 Poly Haven asphalt_02!)
  const totalRoadLen = 700;
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    color: 0xa69b8e,
    roughness: 0.86,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2 + 0.4, totalRoadLen), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -295);
  road.receiveShadow = true;
  scene.add(road);

  // Subtle dashed yellow lane divider & zebra crossings (with polygonOffset to prevent Z-fighting)
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xe6b84c,
    transparent: true,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dashGeo = new THREE.PlaneGeometry(0.18, 2.8);
  const dashCount = Math.floor(620 / 7);
  const dashMesh = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    dummy.position.set(0, 0.012, 12 - i * 7);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  }
  dashMesh.instanceMatrix.needsUpdate = true;
  dashMesh.computeBoundingSphere();
  scene.add(dashMesh);

  // Zebra crossings at key market spots
  const zebraMat = new THREE.MeshBasicMaterial({
    color: 0xeee6d4,
    transparent: true,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const crossingZs = [-18, -145, -280, -430, -585];
  for (const cz of crossingZs) {
    for (let sx = -4.2; sx <= 4.2; sx += 1.05) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 2.9), zebraMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(sx, 0.014, cz);
      scene.add(bar);
    }
  }

  // Subtle golden puddle reflections scattered sparsely on asphalt
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x5c4632,
    roughness: 0.06,
    metalness: 0.85,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (let i = 0; i < 14; i++) {
    const pz = -25 - rng() * 540;
    const px = (rng() - 0.5) * 6.8;
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.65 + rng() * 0.9, 12), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(1.2 + rng() * 0.6, 0.7 + rng() * 0.5, 1);
    p.position.set(px, 0.016, pz);
    scene.add(p);
  }

  // 4. Raised Stone Curbs & CC0 Pavement Sidewalks
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x998e7e,
    roughness: 0.9,
  });
  const walkMat = new THREE.MeshStandardMaterial({
    map: textures.pavement,
    color: 0xc2b29c,
    roughness: 0.92,
  });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, totalRoadLen), curbMat);
    curb.position.set(side * (ROAD_HALF_WIDTH + 0.16), 0.08, -295);
    curb.receiveShadow = true;
    scene.add(curb);

    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.15, totalRoadLen), walkMat);
    walk.position.set(side * (ROAD_HALF_WIDTH + 2.2), 0.075, -295);
    walk.receiveShadow = true;
    scene.add(walk);
  }

  // 5. Start & Finish Heritage Arches
  scene.add(createArch(textures, textures.roadBannerStart, -6));
  scene.add(createArch(textures, textures.roadBannerFinish, -STREET_LENGTH));

  // Decorative painted finish line stripe on road at z = -600
  const finLine = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xf5c342, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  finLine.rotation.x = -Math.PI / 2;
  finLine.position.set(0, 0.018, -STREET_LENGTH);
  scene.add(finLine);

  // 6. Contiguous Left & Right Multi-Storey Mumbai Market Buildings
  let shopCounter = 0;
  for (const side of [-1, 1] as const) {
    let z = 34;
    while (z > -650) {
      const bWidth = 8.4 + rng() * 3.8;
      const bDepth = 9.5 + rng() * 4.5;
      const floors = 2 + Math.floor(rng() * 3); // 2 to 4 storeys!
      const bldg = createShopBuilding(textures, {
        width: bWidth - 0.12,
        depth: bDepth,
        floors,
        shopIdx: shopCounter++,
        side,
        seed: 5000 + shopCounter * 97 + (side > 0 ? 11 : 0),
      });
      bldg.position.set(side * 9.0, 0, z - bWidth * 0.5);
      scene.add(bldg);
      z -= bWidth;
    }
  }

  // Distant silhouette horizon skyline backdrop behind the 600m finish arch so street feels alive
  const farMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3e, roughness: 0.95 });
  for (let i = 0; i < 14; i++) {
    const h = 14 + rng() * 24;
    const w = 10 + rng() * 14;
    const bx = (i - 6.5) * 16 + (rng() - 0.5) * 5;
    const bz = -665 - rng() * 45;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), farMat);
    tower.position.set(bx, h * 0.5, bz);
    scene.add(tower);
  }

  // 7. Utility Poles, Warm Street Lamps, Overhead Catenary Wires & Marigold Torans
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.65, metalness: 0.6 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1e1916, transparent: true, opacity: 0.85 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
  });

  const poleZs: number[] = [];
  for (let pz = 8; pz >= -608; pz -= 28) {
    poleZs.push(pz);
    for (const side of [-1, 1]) {
      const px = side * 5.85;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.115, 7.6, 8), poleMat);
      pole.position.set(px, 3.8, pz);
      scene.add(pole);

      // Crossbar insulator arm
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), poleMat);
      cross.position.set(px - side * 0.1, 7.1, pz);
      scene.add(cross);

      // Angled warm golden streetlamp arm every pole
      const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), poleMat);
      lampArm.rotation.z = side * 1.15;
      lampArm.position.set(px - side * 0.65, 6.25, pz);
      scene.add(lampArm);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lampBulbMat);
      bulb.position.set(px - side * 1.25, 5.9, pz);
      scene.add(bulb);
      streetLampGlows.push(bulb);
    }

    // Overhead crisscross black catenary wires across street!
    if (rng() > 0.15) {
      const wireCount = 2 + Math.floor(rng() * 3);
      for (let w = 0; w < wireCount; w++) {
        const yOff = 6.75 + rng() * 0.9;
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

    // Festive marigold bunting draped across the bazaar every ~56m!
    if (Math.abs(pz) % 56 === 0 && pz <= -28 && pz >= -570) {
      const mStr = createMarigoldString(-8.6, 5.4, 8.6, 5.4, pz, 0.95);
      scene.add(mStr);
      marigoldStrings.push(mStr);
    }
  }

  // Longitudinal side power wires connecting consecutive poles
  for (const side of [-1, 1]) {
    for (let i = 0; i < poleZs.length - 1; i++) {
      for (const strand of [0, 1]) {
        const x = side * (5.65 + strand * 0.35);
        const y = 7.05 + strand * 0.25;
        const z1 = poleZs[i];
        const z2 = poleZs[i + 1];
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push(
            new THREE.Vector3(x, y - Math.sin(t * Math.PI) * (0.45 + strand * 0.2), THREE.MathUtils.lerp(z1, z2, t))
          );
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
      }
    }
  }

  // 8. Market Stalls (Thelas) tucked neatly along curbs (leaving ~7.6m driving lane!)
  const stallPositions: { x: number; z: number; side: -1 | 1 }[] = [];
  for (let z = -22; z >= -572; z -= 21 + rng() * 14) {
    const side: -1 | 1 = rng() > 0.5 ? 1 : -1;
    // Skip right on zebra crossings
    if (crossingZs.some((cz) => Math.abs(cz - z) < 5.5)) continue;
    const sx = side * 4.55;
    const stall = createMarketStall(textures, Math.floor(rng() * 10000));
    stall.position.set(sx, 0, z);
    stall.rotation.y = side === -1 ? 0 : Math.PI;
    scene.add(stall);
    stallPositions.push({ x: sx, z, side });
    obstacles.push({ x: sx, z, rx: 0.9, rz: 1.25 });

    // Vendor tending the stall on the sidewalk edge
    const vendor = createPerson(Math.floor(rng() * 9999), { isVendor: true });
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
      baseX: vendor.root.position.x,
      minZ: z,
      maxZ: z,
    });
  }

  // 9. Lush Multi-Part Banyan, Neem & Flowering Gulmohar Trees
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
    const tree = createTree(textures, sp.kind, 300 + idx * 59);
    tree.position.set(sp.x, 0.14, sp.z);
    scene.add(tree);
  });

  // 10. Pedestrians strolling along sidewalks & a few crossing gently at zebra crossings
  for (let i = 0; i < 36; i++) {
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const isCrosser = i < 4;
    const rig = createPerson(8000 + i * 131);
    if (isCrosser) {
      const cz = crossingZs[i + 1] ?? -145;
      const startX = (i % 2 === 0 ? -4.8 : 4.8);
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
        baseX: 0,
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
        baseX: wx,
        minZ: -595,
        maxZ: 12,
      });
    }
  }

  // 11. Sacred Zebu Street Cows! One crossing mid-street around z = -255m, one resting calmly near z = -458m
  const cowSpecs: { x: number; z: number; walking: boolean; coat: number }[] = [
    { x: -1.4, z: -255, walking: true, coat: 0xebe0cb },
    { x: 3.1, z: -458, walking: false, coat: 0xd9c2a3 },
  ];
  for (const spec of cowSpecs) {
    const rig = createZebuCow(textures, spec.coat);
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

  // 12. 6 Flocks of Blue-Grey Pigeons pecking right on the sunlit street ahead!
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
      const pigeon = createPigeon(home, flockId);
      pigeon.root.rotation.y = rng() * Math.PI * 2;
      scene.add(pigeon.root);
      pigeons.push(pigeon);
    }
  });

  // 13. Moving Ambient Mumbai Traffic (kaali-peeli taxis, scooters, other auto rickshaws)
  const trafficSpecs: { kind: 'taxi' | 'scooter' | 'auto'; laneX: number; z: number; dir: 1 | -1; speed: number }[] = [
    { kind: 'auto', laneX: 2.2, z: -78, dir: -1, speed: 5.5 },
    { kind: 'scooter', laneX: -2.4, z: -125, dir: 1, speed: 7.2 },
    { kind: 'taxi', laneX: 2.4, z: -170, dir: -1, speed: 6.2 },
    { kind: 'scooter', laneX: -2.2, z: -230, dir: 1, speed: 7.8 },
    { kind: 'taxi', laneX: -2.4, z: -312, dir: 1, speed: 6.8 },
    { kind: 'auto', laneX: 2.1, z: -365, dir: -1, speed: 5.2 },
    { kind: 'scooter', laneX: 2.8, z: -415, dir: -1, speed: 7.4 },
    { kind: 'taxi', laneX: -2.4, z: -485, dir: 1, speed: 6.5 },
    { kind: 'auto', laneX: -2.1, z: -552, dir: 1, speed: 5.0 },
  ];
  trafficSpecs.forEach((spec, i) => {
    const veh = createTrafficVehicle(textures, spec.kind, 400 + i * 29);
    veh.laneX = spec.laneX;
    veh.z = spec.z;
    veh.dir = spec.dir;
    veh.speed = spec.speed;
    veh.root.position.set(spec.laneX, 0, spec.z);
    veh.root.rotation.y = spec.dir === 1 ? Math.PI : 0;
    scene.add(veh.root);
    traffic.push(veh);
  });

  // 14. Floating Golden Hour Dust Motes (pooled points that follow the player)
  const moteCount = 260;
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
      color: 0xffd58a,
      size: 0.14,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  scene.add(dustPoints);

  return {
    skyDome,
    dustPoints,
    obstacles,
    walkers,
    cows,
    pigeons,
    traffic,
    streetLampGlows,
    marigoldStrings,
    dispose: () => {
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
