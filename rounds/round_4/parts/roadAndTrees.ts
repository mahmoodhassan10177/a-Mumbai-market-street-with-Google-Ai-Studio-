import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export function buildRoadAndSidewalks(
  scene: THREE.Scene,
  textures: TextureLibrary,
  roadHalfWidth: number,
  streetLen: number
) {
  const totalLen = streetLen + 110;
  const centerZ = -streetLen * 0.5 + 8;

  // Extended dusty ground apron enclosing horizon so zero void edges exist
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(380, 960),
    new THREE.MeshStandardMaterial({ color: 0x523e30, roughness: 0.96 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, -0.08, -300);
  scene.add(apron);

  // Main CC0 Poly Haven asphalt roadway
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    color: 0x9b9084,
    roughness: 0.88,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadHalfWidth * 2 + 0.5, totalLen), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, centerZ);
  road.receiveShadow = true;
  scene.add(road);

  // Darkened gutter wear strips along both curbs (grounds road-curb contact!)
  const gutterMat = new THREE.MeshBasicMaterial({
    color: 0x1d1814,
    transparent: true,
    opacity: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const side of [-1, 1]) {
    const gutter = new THREE.Mesh(new THREE.PlaneGeometry(0.95, totalLen), gutterMat);
    gutter.rotation.x = -Math.PI / 2;
    gutter.position.set(side * (roadHalfWidth - 0.45), 0.008, centerZ);
    scene.add(gutter);
  }

  // Faded yellow center dashed lane markings (InstancedMesh)
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xe6b84c,
    transparent: true,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const dashGeo = new THREE.PlaneGeometry(0.18, 2.7);
  const dashCount = Math.floor((streetLen + 30) / 7);
  const dashMesh = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    dummy.position.set(0, 0.012, 14 - i * 7);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  }
  dashMesh.instanceMatrix.needsUpdate = true;
  dashMesh.computeBoundingSphere();
  scene.add(dashMesh);

  // Weathered white zebra crossings
  const crossingZs = [-18, -145, -280, -430, -585];
  const zebraMat = new THREE.MeshBasicMaterial({
    color: 0xece3cf,
    transparent: true,
    opacity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const cz of crossingZs) {
    for (let sx = -4.2; sx <= 4.2; sx += 1.05) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 2.95), zebraMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(sx, 0.014, cz);
      scene.add(bar);
    }
  }

  // Cast-iron round manhole covers & roadside storm drain grates
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b3530,
    roughness: 0.65,
    metalness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (let mz = -35; mz > -580; mz -= 62) {
    const man = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 14), ironMat);
    man.position.set((mz % 124 === 0 ? -1.4 : 1.1), 0.008, mz);
    scene.add(man);

    for (const side of [-1, 1]) {
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.68), ironMat);
      grate.position.set(side * (roadHalfWidth - 0.28), 0.009, mz - 12);
      scene.add(grate);
    }
  }

  // Subtle damp dark asphalt sheen patches (kept well away from zebra crossings!)
  const puddleMat = new THREE.MeshStandardMaterial({
    map: textures.dustMote,
    color: 0x362a20,
    roughness: 0.14,
    metalness: 0.45,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (let i = 0; i < 12; i++) {
    const pz = -42 - i * 44;
    if (crossingZs.some((cz) => Math.abs(cz - pz) < 9)) continue;
    const px = (i % 2 === 0 ? -1 : 1) * (2.2 + (i % 3) * 0.65);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.1 + (i % 3) * 0.55, 1.35 + (i % 2) * 0.4), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 0.014, pz);
    scene.add(p);
  }

  // Scattered fallen orange/yellow marigold petals & dry leaves along curbs (breaks CG sterility!)
  const petalGeo = new THREE.CircleGeometry(0.065, 5);
  const petalCount = 260;
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xe67e22,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  let pRng = 9001;
  const nextP = () => {
    pRng = (pRng * 1664525 + 1013904223) >>> 0;
    return pRng / 4294967296;
  };
  for (let i = 0; i < petalCount; i++) {
    const side = nextP() > 0.5 ? 1 : -1;
    const px = side * (roadHalfWidth - 0.15 - nextP() * 1.15);
    const pz = 10 - nextP() * (streetLen + 10);
    dummy.position.set(px, 0.016, pz);
    dummy.rotation.set(-Math.PI / 2, 0, nextP() * Math.PI * 2);
    const s = 0.65 + nextP() * 0.9;
    dummy.scale.set(s, s, 1);
    dummy.updateMatrix();
    petals.setMatrixAt(i, dummy.matrix);
  }
  dummy.scale.set(1, 1, 1);
  petals.instanceMatrix.needsUpdate = true;
  petals.computeBoundingSphere();
  scene.add(petals);

  // Iconic alternating yellow-and-black painted Mumbai concrete curb blocks (InstancedMesh!)
  const curbW = 0.32;
  const curbH = 0.16;
  const blockLen = 1.6;
  const blockCountPerSide = Math.floor(totalLen / blockLen);
  const blockGeo = new THREE.BoxGeometry(curbW, curbH, blockLen - 0.03);
  const curbYellowMat = new THREE.MeshStandardMaterial({ color: 0xd9a834, roughness: 0.84 });
  const curbDarkMat = new THREE.MeshStandardMaterial({ color: 0x2a2723, roughness: 0.88 });

  const totalBlocks = blockCountPerSide * 2;
  const halfBlocks = Math.ceil(totalBlocks / 2);
  const instY = new THREE.InstancedMesh(blockGeo, curbYellowMat, halfBlocks);
  const instB = new THREE.InstancedMesh(blockGeo, curbDarkMat, halfBlocks);
  let yIdx = 0;
  let bIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < blockCountPerSide; i++) {
      const bz = 44 - i * blockLen;
      dummy.position.set(side * (roadHalfWidth + curbW * 0.5), curbH * 0.5, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      if (i % 2 === 0 && yIdx < halfBlocks) {
        instY.setMatrixAt(yIdx++, dummy.matrix);
      } else if (bIdx < halfBlocks) {
        instB.setMatrixAt(bIdx++, dummy.matrix);
      }
    }
  }
  instY.instanceMatrix.needsUpdate = true;
  instB.instanceMatrix.needsUpdate = true;
  instY.computeBoundingSphere();
  instB.computeBoundingSphere();
  scene.add(instY, instB);

  // Raised CC0 Poly Haven pavement_02 sidewalks
  const walkMat = new THREE.MeshStandardMaterial({
    map: textures.pavement,
    color: 0xc2b29c,
    roughness: 0.92,
  });
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.15, totalLen), walkMat);
    walk.position.set(side * (roadHalfWidth + 2.2), 0.075, centerZ);
    walk.receiveShadow = true;
    scene.add(walk);
  }

  return crossingZs;
}

export function createRealisticTree(
  textures: TextureLibrary,
  kind: 'neem' | 'banyan' | 'gulmohar',
  seed: number
): THREE.Group {
  const rng = (() => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    color: kind === 'banyan' ? 0x877968 : 0x6b523f,
    roughness: 0.95,
  });

  // Painted brick tree guard plinth ring around base
  const guardMat = new THREE.MeshStandardMaterial({ color: 0xb55d42, roughness: 0.9 });
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.34, 8), guardMat);
  guard.position.y = 0.17;
  group.add(guard);
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b2d21, roughness: 0.98 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.345;
  group.add(soil);

  const height = kind === 'banyan' ? 8.2 + rng() * 1.4 : kind === 'gulmohar' ? 6.9 + rng() * 1.2 : 7.2 + rng() * 1.4;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.15, 0),
    new THREE.Vector3((rng() - 0.5) * 0.48, height * 0.3, (rng() - 0.5) * 0.48),
    new THREE.Vector3((rng() - 0.5) * 0.65, height * 0.58, (rng() - 0.5) * 0.65),
  ]);
  const trunk = new THREE.Mesh(
    new THREE.TubeGeometry(trunkCurve, 10, kind === 'banyan' ? 0.34 : 0.25, 8, false),
    barkMat
  );
  trunk.castShadow = true;
  group.add(trunk);

  // Flared root buttresses gripping ground soil
  for (let r = 0; r < 3; r++) {
    const ra = (r / 3) * Math.PI * 2 + rng() * 0.6;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ra) * 0.48, 0.22, Math.sin(ra) * 0.48),
      new THREE.Vector3(Math.cos(ra) * 0.22, 0.95, Math.sin(ra) * 0.22),
      trunkCurve.getPoint(0.28),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 5, 0.11, 5, false), barkMat));
  }

  // Primary & secondary twisting boughs
  const branchTips: THREE.Vector3[] = [];
  const fork = trunkCurve.getPoint(0.95);
  const numBranches = kind === 'banyan' ? 7 : 6;
  for (let i = 0; i < numBranches; i++) {
    const a = (i / numBranches) * Math.PI * 2 + (rng() - 0.5) * 0.45;
    const spread = (kind === 'banyan' ? 3.5 : kind === 'gulmohar' ? 3.9 : 2.7) + rng() * 0.9;
    const tipY = height * (0.76 + rng() * 0.28);
    const tip = new THREE.Vector3(fork.x + Math.cos(a) * spread, tipY, fork.z + Math.sin(a) * spread);
    const mid = fork.clone().lerp(tip, 0.52);
    mid.y += 0.65 + rng() * 0.45;
    const bCurve = new THREE.CatmullRomCurve3([fork.clone(), mid, tip]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 7, 0.11, 6, false), barkMat);
    branch.castShadow = true;
    group.add(branch);
    branchTips.push(tip);
    branchTips.push(mid.clone().add(new THREE.Vector3(0, 0.65, 0)));

    // Iconic banyan hanging aerial roots
    if (kind === 'banyan' && i % 2 === 0) {
      const rs = mid.clone();
      const re = new THREE.Vector3(rs.x + (rng() - 0.5) * 0.35, 0.2, rs.z + (rng() - 0.5) * 0.35);
      const rCurve = new THREE.CatmullRomCurve3([rs, rs.clone().lerp(re, 0.5), re]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 5, 0.036, 5, false), barkMat));
    }
  }
  branchTips.push(new THREE.Vector3(fork.x, height * 1.04, fork.z));

  const leafTex = kind === 'gulmohar' ? textures.leafGulmohar : textures.leafGreen;
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });

  // Rich overlapping multi-angle foliage spray cards for sunlit golden rim silhouette
  const cardGeo = new THREE.PlaneGeometry(3.25, 2.8);
  for (const tip of branchTips) {
    const cards = 3;
    for (let c = 0; c < cards; c++) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set(
        tip.x + (rng() - 0.5) * 1.35,
        tip.y + (rng() - 0.4) * 0.9,
        tip.z + (rng() - 0.5) * 1.35
      );
      card.rotation.set(
        (rng() - 0.5) * 0.85,
        (c / cards) * Math.PI + rng() * 0.45,
        (rng() - 0.5) * 0.38
      );
      card.scale.setScalar(0.84 + rng() * 0.46);
      card.castShadow = true;
      group.add(card);
    }
  }

  return group;
}
