import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export interface PersonRig {
  root: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  torso: THREE.Group;
  umbrella: THREE.Group;
  phase: number;
}

export interface CowRig {
  root: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  legs: THREE.Group[];
  bell: THREE.Group;
  phase: number;
}

export interface PigeonRig {
  root: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  body: THREE.Group;
  homePos: THREE.Vector3;
  vel: THREE.Vector3;
  flying: boolean;
  flightTime: number;
  flapPhase: number;
  peckPhase: number;
  flockId: number;
  startleCounted: boolean;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createDetailedPerson(
  seed: number,
  options?: { isVendor?: boolean }
): PersonRig {
  const rng = seededRandom(seed);

  const skinPalette = [0x9c6644, 0x8d5524, 0xb07a52, 0x7a4829, 0xa86f49];
  const topPalette = [
    0x943528, 0x264c73, 0xa8601c, 0x1c5442, 0xc7b9a1,
    0x5e284b, 0x8f492e, 0x344a60, 0x7d4e14, 0xa8b5c2,
  ];
  const bottomPalette = [0x2a3342, 0x45372a, 0x1f2630, 0x542624, 0x364237, 0xc8bc9f];
  const isWoman = rng() > 0.48;

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinPalette[Math.floor(rng() * skinPalette.length)],
    roughness: 0.82,
  });
  const topColor = topPalette[Math.floor(rng() * topPalette.length)];
  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.92 });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: isWoman ? topColor : bottomPalette[Math.floor(rng() * bottomPalette.length)],
    roughness: 0.94,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.92 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.82 });

  const root = new THREE.Group();
  root.scale.setScalar(0.95 + rng() * 0.14);

  // Subtle grounded contact shadow right beneath feet
  const pShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 12),
    new THREE.MeshBasicMaterial({ color: 0x160f0a, transparent: true, opacity: 0.36, depthWrite: false })
  );
  pShadow.rotation.x = -Math.PI / 2;
  pShadow.position.y = 0.012;
  root.add(pShadow);

  const legL = new THREE.Group();
  legL.position.set(-0.095, 0.78, 0);
  const legR = new THREE.Group();
  legR.position.set(0.095, 0.78, 0);

  if (isWoman && !options?.isVendor && rng() > 0.25) {
    // Draped pleated sari skirt with contrasting border + hip fullness
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.225, 0.79, 12), bottomMat);
    skirt.scale.set(1.04, 1, 0.86);
    skirt.position.y = 0.44;
    skirt.castShadow = true;
    root.add(skirt);
    const border = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.232, 0.075, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9a432, roughness: 0.78 })
    );
    border.scale.set(1.04, 1, 0.86);
    border.position.y = 0.08;
    root.add(border);
    for (const lg of [legL, legR]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.17), shoeMat);
      foot.position.set(0, -0.74, 0.03);
      lg.add(foot);
      root.add(lg);
    }
  } else {
    for (const lg of [legL, legR]) {
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.56, 4, 8), bottomMat);
      limb.position.y = -0.34;
      limb.castShadow = true;
      lg.add(limb);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.062, 0.195), shoeMat);
      foot.position.set(0, -0.74, 0.04);
      lg.add(foot);
      root.add(lg);
    }
  }

  const torso = new THREE.Group();
  torso.position.y = 0.8;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.148, 0.55, 10), topMat);
  chest.scale.set(1.16, 1, 0.78);
  chest.position.y = 0.28;
  chest.castShadow = true;
  torso.add(chest);

  // Dark waist belt for clean torso-to-trouser break
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.156, 0.156, 0.045, 10),
    new THREE.MeshStandardMaterial({ color: 0x261d16, roughness: 0.82 })
  );
  belt.scale.set(1.14, 1, 0.78);
  belt.position.y = 0.02;
  torso.add(belt);

  // Draped dupatta/pallu sash or woven market shoulder bag!
  if (isWoman) {
    const sashMat = new THREE.MeshStandardMaterial({
      color: rng() > 0.5 ? 0xe0a23b : 0xe3d1ae,
      roughness: 0.9,
    });
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 0.045), sashMat);
    sash.position.set(0.02, 0.3, 0.125);
    sash.rotation.z = 0.42;
    torso.add(sash);
  } else if (!options?.isVendor && rng() > 0.55) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.26, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.9 })
    );
    bag.position.set(0.24, 0.06, -0.02);
    torso.add(bag);
  }

  // Shirt collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 10), topMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.54;
  torso.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.064, 0.12, 8), skinMat);
  neck.position.y = 0.58;
  torso.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), skinMat);
  head.position.y = 0.71;
  head.castShadow = true;
  torso.add(head);

  // Subtle facial features (dark eyes & small nose hint so heads don't read as blank eggs)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1410 });
  for (const es of [-0.04, 0.04]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), eyeMat);
    eye.position.set(es, 0.72, 0.108);
    torso.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.024), skinMat);
  nose.position.set(0, 0.695, 0.116);
  torso.add(nose);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.set(0, 0.725, -0.015);
  torso.add(hair);

  if (isWoman) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), hairMat);
    bun.position.set(0, 0.69, -0.115);
    torso.add(bun);
  } else if (rng() > 0.76) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.125, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0xf0e9da, roughness: 0.88 })
    );
    cap.position.set(0, 0.81, 0);
    torso.add(cap);
  }

  const armL = new THREE.Group();
  armL.position.set(-0.23, 0.48, 0);
  const armR = new THREE.Group();
  armR.position.set(0.23, 0.48, 0);
  for (const ar of [armL, armR]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 4, 8), topMat);
    sleeve.position.y = -0.12;
    ar.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.19, 4, 8), skinMat);
    forearm.position.y = -0.33;
    ar.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), skinMat);
    hand.position.y = -0.45;
    ar.add(hand);
    torso.add(ar);
  }

  // Compact curved rain umbrella held clearly overhead (visible only during RAIN mode!)
  const umbrella = new THREE.Group();
  umbrella.position.set(0.22, 0.34, 0.08);
  const umbPalette = [0x182536, 0x7d2028, 0x164a40, 0x352c58, 0x8f5016, 0x1e446e];
  const umbColor = umbPalette[Math.floor(rng() * umbPalette.length)];
  const umbMat = new THREE.MeshStandardMaterial({
    color: umbColor,
    roughness: 0.28,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const umbCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.45),
    umbMat
  );
  umbCanopy.position.set(-0.22, 0.72, -0.06);
  umbCanopy.scale.set(1.04, 0.58, 1.04);
  umbrella.add(umbCanopy);
  const umbTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.02, 0.075, 6),
    new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.45, metalness: 0.7 })
  );
  umbTip.position.set(-0.22, 1.08, -0.06);
  umbrella.add(umbTip);
  const umbShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.88, 6),
    new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.45, metalness: 0.65 })
  );
  umbShaft.position.set(-0.22, 0.36, -0.06);
  umbrella.add(umbShaft);
  const umbGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.018, 0.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x2d1b10, roughness: 0.78 })
  );
  umbGrip.position.set(-0.22, -0.06, -0.06);
  umbrella.add(umbGrip);
  umbrella.rotation.z = 0.03;
  umbrella.visible = false;
  torso.add(umbrella);

  return { root, legL, legR, armL, armR, torso, umbrella, phase: rng() * Math.PI * 2 };
}

export function createDetailedZebuCow(textures: TextureLibrary, coatHex = 0xcbb698): CowRig {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.96 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x7b5f45, roughness: 0.96 });
  const darkPatchMat = new THREE.MeshStandardMaterial({ color: 0x967c60, roughness: 0.96 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.78 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xc2b299, roughness: 0.52 });
  const garlandMat = new THREE.MeshStandardMaterial({ color: 0xd96012, roughness: 0.88 });
  const tilakMat = new THREE.MeshStandardMaterial({ color: 0xb02424, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc79024, roughness: 0.34, metalness: 0.84 });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 2.75),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.58, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Barrel torso along +Z with natural mottled back/flank patches so cow never blows out flat white
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 1.08, 8, 14), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.02, 0);
  torso.castShadow = true;
  root.add(torso);

  const backPatch = new THREE.Mesh(new THREE.CapsuleGeometry(0.37, 0.78, 6, 10), darkPatchMat);
  backPatch.rotation.x = Math.PI / 2;
  backPatch.position.set(0, 1.11, -0.08);
  backPatch.scale.set(0.95, 1, 0.88);
  root.add(backPatch);

  // Shoulder hump (kood) — iconic Zebu silhouette!
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), shadeMat);
  hump.scale.set(0.84, 1.22, 1.05);
  hump.position.set(0, 1.41, 0.43);
  hump.castShadow = true;
  root.add(hump);

  // Soft pleated drooping dewlap
  const dewlap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.54), coatMat);
  dewlap.position.set(0, 0.78, 0.65);
  dewlap.rotation.x = -0.35;
  root.add(dewlap);

  // Neck + marigold garland + swinging brass bell
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.3, 0.56, 10), coatMat);
  neck.rotation.x = -0.82;
  neck.position.set(0, 1.18, 0.75);
  neck.castShadow = true;
  root.add(neck);

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.05, 8, 14), garlandMat);
  garland.position.set(0, 1.12, 0.75);
  garland.rotation.x = 0.65;
  root.add(garland);

  const bell = new THREE.Group();
  bell.position.set(0, 0.87, 0.86);
  bell.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.06, 0.095, 10), brassMat));
  root.add(bell);

  // Articulated head with sculpted muzzle, drooping ears, swept ivory horns & tilak mark
  const head = new THREE.Group();
  head.position.set(0, 1.32, 0.95);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.48), coatMat);
  skull.position.set(0, 0, 0.16);
  skull.rotation.x = 0.22;
  skull.castShadow = true;
  head.add(skull);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.23), shadeMat);
  muzzle.position.set(0, -0.09, 0.43);
  head.add(muzzle);

  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), tilakMat);
  tilak.position.set(0, 0.125, 0.34);
  head.add(tilak);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.16 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 8), eyeMat);
    eye.position.set(side * 0.16, 0.05, 0.24);
    head.add(eye);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 0.12), shadeMat);
    ear.position.set(side * 0.25, 0.03, 0.04);
    ear.rotation.z = side * -0.58;
    head.add(ear);
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.15, 0.08),
      new THREE.Vector3(side * 0.27, 0.34, 0.02),
      new THREE.Vector3(side * 0.22, 0.5, -0.08),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.032, 6, false), hornMat));
  }
  root.add(head);

  const legs: THREE.Group[] = [];
  const legOffsets: [number, number][] = [
    [-0.25, 0.5],
    [0.25, 0.5],
    [-0.26, -0.52],
    [0.26, -0.52],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.88, lz);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.36, 4, 8), coatMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    leg.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.42, 8), coatMat);
    lower.position.y = -0.58;
    lower.castShadow = true;
    leg.add(lower);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.074, 0.09, 8), hoofMat);
    hoof.position.y = -0.83;
    leg.add(hoof);
    root.add(leg);
    legs.push(leg);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 1.12, -0.89);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.62, 6), coatMat);
  stem.position.y = -0.3;
  stem.rotation.x = -0.15;
  tail.add(stem);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 7), hoofMat);
  tuft.scale.set(0.75, 1.65, 0.75);
  tuft.position.set(0, -0.62, -0.05);
  tail.add(tuft);
  root.add(tail);

  return { root, head, tail, legs, bell, phase: 0 };
}

export function createDetailedPigeon(homePos: THREE.Vector3, flockId: number): PigeonRig {
  const root = new THREE.Group();
  root.position.copy(homePos);
  const body = new THREE.Group();
  root.add(body);

  const greyMat = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.74 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.7 });
  const neckMat = new THREE.MeshStandardMaterial({ color: 0x3f6462, roughness: 0.35, metalness: 0.4 });
  const feetMat = new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), greyMat);
  torso.scale.set(0.86, 0.8, 1.42);
  torso.position.y = 0.14;
  body.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), neckMat);
  head.position.set(0, 0.25, 0.125);
  body.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 6), darkMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.24, 0.21);
  body.add(beak);

  const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.19), darkMat);
  tailFan.position.set(0, 0.11, -0.19);
  tailFan.rotation.x = -0.18;
  body.add(tailFan);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 4), feetMat);
    leg.position.set(side * 0.04, 0.04, 0);
    body.add(leg);
  }

  const wingShapeL = new THREE.Shape();
  wingShapeL.moveTo(0, 0.05);
  wingShapeL.quadraticCurveTo(-0.14, 0.06, -0.29, -0.02);
  wingShapeL.quadraticCurveTo(-0.18, -0.1, 0, -0.07);
  wingShapeL.closePath();
  const wingGeoL = new THREE.ShapeGeometry(wingShapeL, 6);
  wingGeoL.rotateX(-Math.PI / 2);

  const wingShapeR = new THREE.Shape();
  wingShapeR.moveTo(0, 0.05);
  wingShapeR.quadraticCurveTo(0.14, 0.06, 0.29, -0.02);
  wingShapeR.quadraticCurveTo(0.18, -0.1, 0, -0.07);
  wingShapeR.closePath();
  const wingGeoR = new THREE.ShapeGeometry(wingShapeR, 6);
  wingGeoR.rotateX(-Math.PI / 2);

  const wingMat = new THREE.MeshStandardMaterial({ color: 0x7d858e, roughness: 0.78, side: THREE.DoubleSide });
  const wingL = new THREE.Group();
  wingL.position.set(-0.075, 0.175, 0.02);
  wingL.add(new THREE.Mesh(wingGeoL, wingMat));
  wingL.rotation.set(0.18, 1.18, 1.38);
  body.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.075, 0.175, 0.02);
  wingR.add(new THREE.Mesh(wingGeoR, wingMat));
  wingR.rotation.set(0.18, -1.18, -1.38);
  body.add(wingR);

  return {
    root,
    wingL,
    wingR,
    body,
    homePos: homePos.clone(),
    vel: new THREE.Vector3(),
    flying: false,
    flightTime: 0,
    flapPhase: Math.random() * Math.PI * 2,
    peckPhase: Math.random() * Math.PI * 2,
    flockId,
    startleCounted: false,
  };
}
