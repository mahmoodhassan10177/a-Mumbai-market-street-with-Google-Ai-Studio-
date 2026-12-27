import * as THREE from 'three';
import type { TextureLibrary } from './textures';

export interface RickshawRig {
  root: THREE.Group;
  body: THREE.Group;
  frontFork: THREE.Group;
  frontWheel: THREE.Group;
  rearWheelL: THREE.Group;
  rearWheelR: THREE.Group;
  handlebar: THREE.Group;
  garland: THREE.Group;
  wiper: THREE.Group;
  speedoNeedle: THREE.Object3D;
  driverFigure: THREE.Group;
  brakeLightMat: THREE.MeshStandardMaterial;
}

export interface PersonRig {
  root: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  torso: THREE.Group;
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

export interface TrafficRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  kind: 'taxi' | 'scooter' | 'auto';
  laneX: number;
  z: number;
  dir: 1 | -1; // -1 moves forward along -Z (same way as player), +1 oncoming along +Z
  speed: number;
  radiusX: number;
  radiusZ: number;
}

function makeWheel(radius: number, width: number, rimColor = 0xd6d2c8): THREE.Group {
  const g = new THREE.Group();
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x1b1a19,
    roughness: 0.92,
    metalness: 0.04,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.32,
    metalness: 0.82,
  });
  const tyre = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, radius * 0.28, 10, 18),
    tyreMat
  );
  tyre.rotation.y = Math.PI / 2;
  tyre.castShadow = true;
  g.add(tyre);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, width * 0.9, 14),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.2, radius * 0.22, width * 1.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x2f2d2a, roughness: 0.4, metalness: 0.65 })
  );
  cap.rotation.z = Math.PI / 2;
  g.add(cap);

  // Subtle lug bolts for visible rotation cue
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, width * 1.05, 6),
      new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.35, metalness: 0.85 })
    );
    lug.rotation.z = Math.PI / 2;
    lug.position.set(0, Math.cos(a) * radius * 0.31, Math.sin(a) * radius * 0.31);
    g.add(lug);
  }
  return g;
}

export function createAutoRickshaw(textures: TextureLibrary, yellowHex = 0xf2b705, bodyBlackHex = 0x191a1c): RickshawRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const blackSteelMat = new THREE.MeshPhysicalMaterial({
    color: bodyBlackHex,
    roughness: 0.32,
    metalness: 0.45,
    clearcoat: 0.75,
    clearcoatRoughness: 0.24,
  });
  const yellowPaintMat = new THREE.MeshPhysicalMaterial({
    color: yellowHex,
    roughness: 0.3,
    metalness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.2,
  });
  const canvasRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1e1c1a,
    roughness: 0.92,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9d7d0,
    roughness: 0.18,
    metalness: 0.95,
  });
  const vinylSeatMat = new THREE.MeshStandardMaterial({
    color: 0x2b241f,
    roughness: 0.65,
    metalness: 0.08,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2c2f33,
    roughness: 0.52,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4f8,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    clearcoat: 1.0,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xff2211,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  // Soft radial contact shadow under the rickshaw
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // Chassis floor pan (low, wide rear, tapered front toward -Z)
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.62, -1.05);
  floorShape.lineTo(0.62, -1.05);
  floorShape.lineTo(0.62, 0.35);
  floorShape.quadraticCurveTo(0.58, 0.92, 0.26, 1.18);
  floorShape.lineTo(-0.26, 1.18);
  floorShape.quadraticCurveTo(-0.58, 0.92, -0.62, 0.35);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  floorGeo.rotateX(-Math.PI / 2);
  // Note: rotateX(-PI/2) maps +Y shape -> -Z forward! So +1.18 is front nose (-Z)!
  const floorMesh = new THREE.Mesh(floorGeo, darkMetalMat);
  floorMesh.position.y = 0.3;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  body.add(floorMesh);

  // Iconic rounded rear engine body & passenger tub (black lower + yellow upper belt)
  const rearLowerShape = new THREE.Shape();
  rearLowerShape.moveTo(-0.64, -1.16);
  rearLowerShape.lineTo(0.64, -1.16);
  rearLowerShape.lineTo(0.66, -0.18);
  rearLowerShape.lineTo(-0.66, -0.18);
  rearLowerShape.closePath();

  // Actually build clean side-extruded silhouette for the classic Bajaj-inspired Mumbai profile!
  const sideHull = new THREE.Shape();
  sideHull.moveTo(-1.18, 0.38); // rear bottom
  sideHull.lineTo(-1.24, 0.72); // rear bumper taper
  sideHull.quadraticCurveTo(-1.22, 1.02, -0.98, 1.06); // rear deck corner
  sideHull.lineTo(-0.36, 1.06); // side waist rear
  sideHull.lineTo(-0.3, 0.44); // rear door entry cutout
  sideHull.lineTo(0.54, 0.44); // floor sill
  sideHull.lineTo(0.58, 0.96); // front bulkhead edge
  sideHull.lineTo(0.84, 0.92); // front cowl top
  sideHull.quadraticCurveTo(1.22, 0.88, 1.24, 0.56); // classic rounded nose!
  sideHull.lineTo(1.16, 0.38); // nose chin
  sideHull.closePath();

  const yellowSideShape = new THREE.Shape();
  yellowSideShape.moveTo(-1.2, 0.72);
  yellowSideShape.quadraticCurveTo(-1.2, 1.02, -0.98, 1.06);
  yellowSideShape.lineTo(-0.36, 1.06);
  yellowSideShape.lineTo(-0.32, 0.72);
  yellowSideShape.closePath();

  // Rear black lower shell
  const rearBlack = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.38, 0.96),
    blackSteelMat
  );
  rearBlack.position.set(0, 0.58, 0.74);
  rearBlack.castShadow = true;
  rearBlack.receiveShadow = true;
  body.add(rearBlack);

  // Rear yellow upper cowl with gentle rounded back
  const rearYellow = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.36, 0.92),
    yellowPaintMat
  );
  rearYellow.position.set(0, 0.93, 0.74);
  rearYellow.castShadow = true;
  rearYellow.receiveShadow = true;
  body.add(rearYellow);

  // Curved rear deck bevel
  const rearCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 1.35, 10, 1, false, 0, Math.PI),
    yellowPaintMat
  );
  rearCap.rotation.z = Math.PI / 2;
  rearCap.rotation.x = Math.PI / 2;
  rearCap.position.set(0, 0.93, 1.19);
  body.add(rearCap);

  // Rear louvered engine vent slats
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.028, 0.04), darkMetalMat);
    slat.position.set(0, 0.49 + i * 0.068, 1.23);
    slat.rotation.x = -0.35;
    body.add(slat);
  }

  // Side flared rear mudguards covering twin rear wheels
  for (const side of [-1, 1]) {
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14, 1, false, 0, Math.PI),
      blackSteelMat
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.set(side * 0.62, 0.38, 0.68);
    fender.castShadow = true;
    body.add(fender);

    // Side yellow door panel rail between rear tub and front cowl
    const sidePost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.14), yellowPaintMat);
    sidePost.position.set(side * 0.63, 0.68, 0.22);
    body.add(sidePost);

    // Iconic slim yellow waist strip curving toward front
    const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.96), yellowPaintMat);
    sillTrim.position.set(side * 0.64, 0.42, -0.18);
    body.add(sillTrim);

    // Chrome side grab bar for passengers
    const grabCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.66, 1.02, 0.34),
      new THREE.Vector3(side * 0.66, 1.06, -0.14),
      new THREE.Vector3(side * 0.64, 0.88, -0.38),
    ]);
    const grabBar = new THREE.Mesh(new THREE.TubeGeometry(grabCurve, 10, 0.018, 6, false), chromeMat);
    body.add(grabBar);
  }

  // Classic curved front nose shield (black lower + yellow upper cowling)
  const nosePts = [
    new THREE.Vector2(0.02, 0.36),
    new THREE.Vector2(0.56, 0.36),
    new THREE.Vector2(0.6, 0.66),
    new THREE.Vector2(0.52, 0.96),
    new THREE.Vector2(0.32, 1.05),
    new THREE.Vector2(0.0, 1.07),
  ];
  const noseBlack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.58, 0.36, 16, 1, false, Math.PI * 0.5, Math.PI),
    blackSteelMat
  );
  noseBlack.position.set(0, 0.56, -0.78);
  noseBlack.scale.set(1.12, 1.0, 0.88);
  noseBlack.castShadow = true;
  body.add(noseBlack);

  const noseYellow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.54, 0.34, 16, 1, false, Math.PI * 0.5, Math.PI),
    yellowPaintMat
  );
  noseYellow.position.set(0, 0.9, -0.78);
  noseYellow.scale.set(1.1, 1.0, 0.86);
  noseYellow.castShadow = true;
  body.add(noseYellow);

  // Inner curved dashboard backing plate so cockpit view looks finished & solid
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.28), blackSteelMat);
  dashBody.position.set(0, 0.96, -0.84);
  body.add(dashBody);

  // Upper yellow front cowl lip beneath windshield
  const cowlLip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.32), yellowPaintMat);
  cowlLip.position.set(0, 1.09, -0.92);
  body.add(cowlLip);

  // Rounded front dome trim ring (use nosePts to avoid unused var & add genuine lip)
  void nosePts;
  void sideHull;
  void yellowSideShape;

  // Curved front bumper bar (chrome)
  const bumperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.44, -0.96),
    new THREE.Vector3(-0.44, 0.44, -1.26),
    new THREE.Vector3(0, 0.44, -1.32),
    new THREE.Vector3(0.44, 0.44, -1.26),
    new THREE.Vector3(0.62, 0.44, -0.96),
  ]);
  const frontBumper = new THREE.Mesh(new THREE.TubeGeometry(bumperCurve, 18, 0.024, 8, false), chromeMat);
  body.add(frontBumper);

  // Rear chrome crash bumper
  const rearBumperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 0.44, 1.14),
    new THREE.Vector3(-0.56, 0.44, 1.32),
    new THREE.Vector3(0.56, 0.44, 1.32),
    new THREE.Vector3(0.66, 0.44, 1.14),
  ]);
  const rearBumper = new THREE.Mesh(new THREE.TubeGeometry(rearBumperCurve, 14, 0.024, 8, false), chromeMat);
  body.add(rearBumper);

  // Iconic round headlight bezel + warm glowing lens + twin amber indicators
  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.12, 16), chromeMat);
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.72, -1.27);
  body.add(hlHousing);

  const hlLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd275,
      emissiveIntensity: 1.6,
      roughness: 0.12,
    })
  );
  hlLens.rotation.x = -Math.PI / 2;
  hlLens.position.set(0, 0.72, -1.32);
  body.add(hlLens);

  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.05), amberMat);
    ind.position.set(side * 0.44, 0.75, -1.16);
    body.add(ind);

    // Rear tail/brake lamps
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.045), brakeLightMat);
    tail.position.set(side * 0.46, 0.62, 1.24);
    body.add(tail);

    const rearInd = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.09, 0.045), amberMat);
    rearInd.position.set(side * 0.59, 0.62, 1.24);
    body.add(rearInd);
  }

  // Yellow Mumbai license plates (MH 01 TA 4092)
  const plateFrontMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.115),
    new THREE.MeshStandardMaterial({ map: textures.plateFront, roughness: 0.55 })
  );
  plateFrontMesh.position.set(0, 0.53, -1.29);
  plateFrontMesh.rotation.y = Math.PI;
  body.add(plateFrontMesh);

  const plateRearMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.12),
    new THREE.MeshStandardMaterial({ map: textures.plateRear, roughness: 0.55 })
  );
  plateRearMesh.position.set(0, 0.88, 1.23);
  body.add(plateRearMesh);

  // Windshield steel frame pillars + curved glass + wiper
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.68, 8), yellowPaintMat);
    pillar.position.set(side * 0.56, 1.4, -0.84);
    pillar.rotation.x = 0.22;
    body.add(pillar);

    // Side-view mirrors mounted on pillars
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), chromeMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(side * 0.65, 1.32, -0.82);
    body.add(arm);

    const mirrorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 12), blackSteelMat);
    mirrorHousing.rotation.x = Math.PI / 2;
    mirrorHousing.position.set(side * 0.74, 1.34, -0.8);
    body.add(mirrorHousing);

    const mirrorGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.058, 12),
      new THREE.MeshStandardMaterial({ color: 0xe6eff5, roughness: 0.05, metalness: 0.96 })
    );
    mirrorGlass.position.set(side * 0.74, 1.34, -0.785);
    body.add(mirrorGlass);
  }

  // Windshield top horizontal bar & bottom gasket
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.055, 0.05), blackSteelMat);
  wsTop.position.set(0, 1.72, -0.76);
  body.add(wsTop);
  const wsBot = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.045, 0.045), blackSteelMat);
  wsBot.position.set(0, 1.13, -0.9);
  body.add(wsBot);

  // Windshield glass pane (front view unobstructed!)
  const wsGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.59), glassMat);
  wsGlass.position.set(0, 1.425, -0.835);
  wsGlass.rotation.x = -0.22;
  wsGlass.renderOrder = 2;
  body.add(wsGlass);

  // Articulated windshield wiper
  const wiper = new THREE.Group();
  wiper.position.set(0, 1.15, -0.91);
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.38, 0.012), darkMetalMat);
  wiperBlade.position.set(0, 0.19, 0);
  wiper.add(wiperBlade);
  wiper.rotation.z = -0.55;
  body.add(wiper);

  // Hanging marigold garland across top of windshield (iconic Mumbai detail!)
  const garland = new THREE.Group();
  garland.position.set(0, 1.69, -0.74);
  const flowerMatOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 });
  const flowerMatYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 });
  const leafBeadMat = new THREE.MeshStandardMaterial({ color: 0x2f6f2d, roughness: 0.8 });
  const numBeads = 13;
  for (let i = 0; i < numBeads; i++) {
    const t = i / (numBeads - 1);
    const x = (t - 0.5) * 0.96;
    const droop = Math.sin(t * Math.PI) * 0.11;
    const mat = i % 3 === 0 ? flowerMatYellow : i % 3 === 1 ? flowerMatOrange : leafBeadMat;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(i % 3 === 2 ? 0.022 : 0.032, 7, 6), mat);
    bead.position.set(x, -droop - 0.02, 0.015);
    garland.add(bead);
  }
  body.add(garland);

  // Ribbed curved black canvas canopy roof spanning windshield to rear tub
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.63, 0);
  roofShape.quadraticCurveTo(-0.62, 0.19, 0, 0.22);
  roofShape.quadraticCurveTo(0.62, 0.19, 0.63, 0);
  roofShape.lineTo(0.58, -0.02);
  roofShape.quadraticCurveTo(0.57, 0.14, 0, 0.17);
  roofShape.quadraticCurveTo(-0.57, 0.14, -0.58, -0.02);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.94,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const roofMesh = new THREE.Mesh(roofGeo, canvasRoofMat);
  roofMesh.position.set(0, 1.69, -0.78);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  body.add(roofMesh);

  // Canvas rear drop curtain with clear plastic oval rear window
  const rearCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.66, 0.045), canvasRoofMat);
  rearCurtain.position.set(0, 1.4, 1.13);
  rearCurtain.castShadow = true;
  body.add(rearCurtain);

  const rearWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.28),
    new THREE.MeshPhysicalMaterial({ color: 0xe8e2d5, roughness: 0.25, metalness: 0.0, transparent: true, opacity: 0.5 })
  );
  rearWin.position.set(0, 1.42, 1.16);
  body.add(rearWin);

  // Rear structural support posts holding canopy
  for (const side of [-1, 1]) {
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 8), darkMetalMat);
    rp.position.set(side * 0.6, 1.38, 1.05);
    body.add(rp);
    const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.72, 8), darkMetalMat);
    mp.position.set(side * 0.6, 1.38, 0.22);
    body.add(mp);
  }

  // Interior: driver seat & passenger rear bench
  const driverSeatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.38), vinylSeatMat);
  driverSeatBase.position.set(0, 0.74, -0.14);
  body.add(driverSeatBase);
  const driverSeatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.09), vinylSeatMat);
  driverSeatBack.position.set(0, 0.96, 0.04);
  driverSeatBack.rotation.x = -0.14;
  body.add(driverSeatBack);

  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.18, 0.48), vinylSeatMat);
  rearBench.position.set(0, 0.76, 0.68);
  body.add(rearBench);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.46, 0.12), vinylSeatMat);
  rearBack.position.set(0, 1.04, 0.96);
  rearBack.rotation.x = -0.12;
  body.add(rearBack);

  // Exhaust pipe underside
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.55, 8), darkMetalMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.34, 0.28, 1.02);
  body.add(exhaust);

  // Dashboard instruments (speedometer dial + fare meter) for driver's seat View 2!
  const speedoBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.076, 0.04, 16), chromeMat);
  speedoBody.rotation.x = Math.PI * 0.36;
  speedoBody.position.set(0, 1.09, -0.78);
  body.add(speedoBody);

  const speedoFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 16),
    new THREE.MeshBasicMaterial({ map: textures.speedoDial })
  );
  speedoFace.position.set(0, 1.11, -0.765);
  speedoFace.rotation.x = -Math.PI * 0.14;
  body.add(speedoFace);

  const speedoNeedle = new THREE.Group();
  speedoNeedle.position.set(0, 1.11, -0.758);
  speedoNeedle.rotation.x = -Math.PI * 0.14;
  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.048, 0.004),
    new THREE.MeshBasicMaterial({ color: 0xff4526 })
  );
  needleMesh.position.y = 0.02;
  speedoNeedle.add(needleMesh);
  body.add(speedoNeedle);

  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.125, 0.08), darkMetalMat);
  meterBox.position.set(0.36, 1.13, -0.78);
  body.add(meterBox);
  const meterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.185, 0.112),
    new THREE.MeshBasicMaterial({ map: textures.fareMeter })
  );
  meterFace.position.set(0.36, 1.13, -0.738);
  body.add(meterFace);

  // Steering handlebar assembly (rotates when steering!)
  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.99, -0.68);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 8), darkMetalMat);
  stem.position.y = -0.14;
  handlebar.add(stem);

  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.04, 0.09),
    new THREE.Vector3(-0.16, 0.05, -0.01),
    new THREE.Vector3(0.16, 0.05, -0.01),
    new THREE.Vector3(0.34, 0.04, 0.09),
  ]);
  const barTube = new THREE.Mesh(new THREE.TubeGeometry(barCurve, 14, 0.018, 8, false), chromeMat);
  handlebar.add(barTube);

  const gripMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.95 });
  for (const side of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 10), gripMat);
    grip.rotation.z = Math.PI / 2;
    grip.rotation.y = side * -0.35;
    grip.position.set(side * 0.31, 0.042, 0.07);
    handlebar.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.018), chromeMat);
    lever.position.set(side * 0.25, 0.025, 0.015);
    handlebar.add(lever);
  }
  body.add(handlebar);

  // Front steering fork + mudguard + single front wheel
  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0.28, -1.04);
  const frontWheel = makeWheel(0.28, 0.16);
  frontFork.add(frontWheel);

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14, 1, false, 0, Math.PI * 0.9),
    yellowPaintMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.rotation.x = -0.35;
  frontFender.position.set(0, 0.04, 0);
  frontFork.add(frontFender);

  const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), darkMetalMat);
  forkTube.position.set(0.08, 0.2, 0.02);
  frontFork.add(forkTube);
  root.add(frontFork);

  // Twin rear wheels
  const rearWheelL = makeWheel(0.28, 0.17);
  rearWheelL.position.set(-0.62, 0.28, 0.68);
  root.add(rearWheelL);

  const rearWheelR = makeWheel(0.28, 0.17);
  rearWheelR.position.set(0.62, 0.28, 0.68);
  root.add(rearWheelR);

  // Driver figure seated inside (hidden in 'driver' cockpit camera!)
  const driverFigure = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xc8b594, roughness: 0.85 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x3a404a, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5a3c, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 });

  const dTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.32, 6, 10), shirtMat);
  dTorso.position.set(0, 1.09, -0.14);
  dTorso.rotation.x = 0.16;
  driverFigure.add(dTorso);

  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
  dHead.position.set(0, 1.44, -0.19);
  driverFigure.add(dHead);

  const dHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  dHair.position.set(0, 1.46, -0.18);
  driverFigure.add(dHair);

  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 4, 8), pantMat);
    thigh.rotation.x = Math.PI / 2 - 0.1;
    thigh.position.set(side * 0.11, 0.82, -0.32);
    driverFigure.add(thigh);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 4, 8), shirtMat);
    arm.position.set(side * 0.22, 1.09, -0.4);
    arm.rotation.x = Math.PI * 0.42;
    arm.rotation.z = side * -0.18;
    driverFigure.add(arm);
  }
  body.add(driverFigure);

  return {
    root,
    body,
    frontFork,
    frontWheel,
    rearWheelL,
    rearWheelR,
    handlebar,
    garland,
    wiper,
    speedoNeedle,
    driverFigure,
    brakeLightMat,
  };
}

export function createPerson(
  seed: number,
  options?: { isVendor?: boolean }
): PersonRig {
  const rng = (() => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  const skinPalette = [0x9c6644, 0x8d5524, 0xb07a52, 0x7a4829, 0xa86f49];
  const topPalette = [
    0xc44536, 0x2b6cb0, 0xd97706, 0x1e6b52, 0xe8d8be,
    0x7c2d64, 0xb85d38, 0x3f5b78, 0xa16207, 0xdbeafe,
  ];
  const bottomPalette = [0x2d3748, 0x4a3b2e, 0x1f2937, 0x6e2b2b, 0x3b4d3e, 0xe5d9c5];
  const isWoman = rng() > 0.48;

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinPalette[Math.floor(rng() * skinPalette.length)],
    roughness: 0.78,
  });
  const topColor = topPalette[Math.floor(rng() * topPalette.length)];
  const topMat = new THREE.MeshStandardMaterial({
    color: topColor,
    roughness: 0.88,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: isWoman ? topColor : bottomPalette[Math.floor(rng() * bottomPalette.length)],
    roughness: 0.9,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.92 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.82 });

  const root = new THREE.Group();
  const scale = 0.94 + rng() * 0.14;
  root.scale.setScalar(scale);

  const legL = new THREE.Group();
  legL.position.set(-0.095, 0.78, 0);
  const legR = new THREE.Group();
  legR.position.set(0.095, 0.78, 0);

  if (isWoman && !options?.isVendor && rng() > 0.3) {
    // Sari / long skirt silhouette
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.78, 10), bottomMat);
    skirt.position.y = 0.44;
    skirt.castShadow = true;
    root.add(skirt);
    for (const lg of [legL, legR]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.18), shoeMat);
      foot.position.set(0, -0.74, 0.03);
      lg.add(foot);
      root.add(lg);
    }
  } else {
    for (const lg of [legL, legR]) {
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.56, 4, 8), bottomMat);
      limb.position.y = -0.34;
      limb.castShadow = true;
      lg.add(limb);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.065, 0.2), shoeMat);
      foot.position.set(0, -0.74, 0.04);
      lg.add(foot);
      root.add(lg);
    }
  }

  const torso = new THREE.Group();
  torso.position.y = 0.8;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.54, 10), topMat);
  chest.scale.set(1.12, 1, 0.76);
  chest.position.y = 0.28;
  chest.castShadow = true;
  torso.add(chest);

  // Draped dupatta / pallu sash for women or kurta accent
  if (isWoman) {
    const sashMat = new THREE.MeshStandardMaterial({
      color: rng() > 0.5 ? 0xf2b84b : 0xf4e4c4,
      roughness: 0.86,
    });
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.06), sashMat);
    sash.position.set(0.02, 0.3, 0.13);
    sash.rotation.z = 0.42;
    torso.add(sash);
  }

  // Head + neck + hair/cap
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 8), skinMat);
  neck.position.y = 0.58;
  torso.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skinMat);
  head.position.y = 0.71;
  head.castShadow = true;
  torso.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.set(0, 0.725, -0.015);
  torso.add(hair);

  if (isWoman) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), hairMat);
    bun.position.set(0, 0.69, -0.115);
    torso.add(bun);
  } else if (rng() > 0.78) {
    // Classic white Gandhi / cotton cap or colorful turban hint
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.125, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.88 })
    );
    cap.position.set(0, 0.81, 0);
    torso.add(cap);
  }

  // Arms
  const armL = new THREE.Group();
  armL.position.set(-0.23, 0.48, 0);
  const armR = new THREE.Group();
  armR.position.set(0.23, 0.48, 0);
  for (const ar of [armL, armR]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 4, 8), topMat);
    sleeve.position.y = -0.12;
    ar.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.2, 4, 8), skinMat);
    forearm.position.y = -0.34;
    ar.add(forearm);
    torso.add(ar);
  }

  return {
    root,
    legL,
    legR,
    armL,
    armR,
    torso,
    phase: rng() * Math.PI * 2,
  };
}

export function createZebuCow(textures: TextureLibrary, coatHex = 0xe6dac3): CowRig {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.88 });
  const darkPatchMat = new THREE.MeshStandardMaterial({ color: 0x8f745a, roughness: 0.9 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x26201b, roughness: 0.72 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb4, roughness: 0.45 });
  const garlandMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  const tilakMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a12b, roughness: 0.25, metalness: 0.88 });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.7),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.52, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Barrel torso along Z (+Z is forward for the cow!)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.05, 8, 14), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.02, 0);
  torso.castShadow = true;
  root.add(torso);

  // Distinctive Indian Zebu shoulder hump (kood)!
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), darkPatchMat);
  hump.scale.set(0.85, 1.18, 1.05);
  hump.position.set(0, 1.4, 0.42);
  hump.castShadow = true;
  root.add(hump);

  // Chest dewlap drape
  const dewlap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.52), coatMat);
  dewlap.position.set(0, 0.78, 0.64);
  dewlap.rotation.x = -0.35;
  root.add(dewlap);

  // Neck + marigold garland + brass bell
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.29, 0.54, 10), coatMat);
  neck.rotation.x = -0.82;
  neck.position.set(0, 1.18, 0.74);
  neck.castShadow = true;
  root.add(neck);

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.048, 8, 14), garlandMat);
  garland.position.set(0, 1.12, 0.74);
  garland.rotation.x = 0.65;
  root.add(garland);

  const bell = new THREE.Group();
  bell.position.set(0, 0.87, 0.85);
  const bellCone = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.09, 10), brassMat);
  bell.add(bellCone);
  root.add(bell);

  // Articulated head
  const head = new THREE.Group();
  head.position.set(0, 1.32, 0.94);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.48), coatMat);
  skull.position.set(0, 0, 0.16);
  skull.rotation.x = 0.22;
  skull.castShadow = true;
  head.add(skull);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.21, 0.22), darkPatchMat);
  muzzle.position.set(0, -0.09, 0.42);
  head.add(muzzle);

  // Red tilak blessing mark
  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), tilakMat);
  tilak.position.set(0, 0.12, 0.34);
  head.add(tilak);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.2 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(side * 0.16, 0.05, 0.24);
    head.add(eye);

    // Drooping Zebu ears
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.12), darkPatchMat);
    ear.position.set(side * 0.24, 0.03, 0.04);
    ear.rotation.z = side * -0.58;
    head.add(ear);

    // Swept curved ivory horns
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.15, 0.08),
      new THREE.Vector3(side * 0.26, 0.32, 0.02),
      new THREE.Vector3(side * 0.22, 0.48, -0.08),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.032, 6, false), hornMat);
    head.add(horn);
  }
  root.add(head);

  // Four jointed legs with hooves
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
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.36, 4, 8), coatMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    leg.add(upper);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.42, 8), coatMat);
    lower.position.y = -0.58;
    lower.castShadow = true;
    leg.add(lower);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.09, 8), hoofMat);
    hoof.position.y = -0.83;
    leg.add(hoof);
    root.add(leg);
    legs.push(leg);
  }

  // Swaying tail with dark tuft
  const tail = new THREE.Group();
  tail.position.set(0, 1.12, -0.88);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.62, 6), coatMat);
  tailStem.position.y = -0.3;
  tailStem.rotation.x = -0.15;
  tail.add(tailStem);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.058, 7, 7), hoofMat);
  tuft.scale.set(0.75, 1.6, 0.75);
  tuft.position.set(0, -0.62, -0.05);
  tail.add(tuft);
  root.add(tail);

  return { root, head, tail, legs, bell, phase: 0 };
}

export function createPigeon(homePos: THREE.Vector3, flockId: number): PigeonRig {
  const root = new THREE.Group();
  root.position.copy(homePos);

  const body = new THREE.Group();
  root.add(body);

  const greyMat = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.76 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.72 });
  const neckSheenMat = new THREE.MeshStandardMaterial({ color: 0x456362, roughness: 0.38, metalness: 0.35 });
  const feetMat = new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), greyMat);
  torso.scale.set(0.85, 0.8, 1.38);
  torso.position.y = 0.14;
  body.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), neckSheenMat);
  head.position.set(0, 0.25, 0.12);
  body.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 6), darkMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.24, 0.2);
  body.add(beak);

  const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.18), darkMat);
  tailFan.position.set(0, 0.11, -0.18);
  tailFan.rotation.x = -0.18;
  body.add(tailFan);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 4), feetMat);
    leg.position.set(side * 0.04, 0.04, 0);
    body.add(leg);
  }

  // Articulated flapping wings!
  const wingGeo = new THREE.BoxGeometry(0.28, 0.02, 0.16);
  const wingL = new THREE.Group();
  wingL.position.set(-0.07, 0.18, 0.01);
  const wingMeshL = new THREE.Mesh(wingGeo, greyMat);
  wingMeshL.position.x = -0.13;
  wingL.add(wingMeshL);
  const barL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.036), darkMat);
  barL.position.set(-0.14, 0.005, -0.04);
  wingL.add(barL);
  body.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.07, 0.18, 0.01);
  const wingMeshR = new THREE.Mesh(wingGeo, greyMat);
  wingMeshR.position.x = 0.13;
  wingR.add(wingMeshR);
  const barR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.036), darkMat);
  barR.position.set(0.14, 0.005, -0.04);
  wingR.add(barR);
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

export function createTree(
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
    color: kind === 'banyan' ? 0x8a7d6c : 0x705844,
    roughness: 0.94,
  });

  const height = kind === 'banyan' ? 7.8 + rng() * 1.4 : kind === 'gulmohar' ? 6.6 + rng() * 1.4 : 6.9 + rng() * 1.5;

  // Main curved trunk via TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rng() - 0.5) * 0.45, height * 0.28, (rng() - 0.5) * 0.45),
    new THREE.Vector3((rng() - 0.5) * 0.65, height * 0.58, (rng() - 0.5) * 0.65),
  ]);
  const trunk = new THREE.Mesh(
    new THREE.TubeGeometry(trunkCurve, 8, kind === 'banyan' ? 0.34 : 0.24, 7, false),
    barkMat
  );
  trunk.castShadow = true;
  group.add(trunk);

  // Branch tips where lush alphaTest foliage sprays attach
  const branchTips: THREE.Vector3[] = [];
  const numBranches = kind === 'banyan' ? 6 : 5;
  const forkPt = trunkCurve.getPoint(0.95);
  for (let i = 0; i < numBranches; i++) {
    const a = (i / numBranches) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const spread = (kind === 'banyan' ? 3.2 : kind === 'gulmohar' ? 3.6 : 2.5) + rng() * 0.9;
    const tipY = height * (0.78 + rng() * 0.28);
    const tip = new THREE.Vector3(
      forkPt.x + Math.cos(a) * spread,
      tipY,
      forkPt.z + Math.sin(a) * spread
    );
    const mid = forkPt.clone().lerp(tip, 0.5);
    mid.y += 0.6 + rng() * 0.5;
    const bCurve = new THREE.CatmullRomCurve3([forkPt.clone(), mid, tip]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.11, 6, false), barkMat);
    group.add(branch);
    branchTips.push(tip);

    // Hanging banyan aerial roots!
    if (kind === 'banyan' && i % 2 === 0) {
      const rootStart = mid.clone();
      const rootEnd = new THREE.Vector3(rootStart.x + (rng() - 0.5) * 0.3, 0, rootStart.z + (rng() - 0.5) * 0.3);
      const rCurve = new THREE.CatmullRomCurve3([rootStart, rootStart.clone().lerp(rootEnd, 0.5), rootEnd]);
      const aerial = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 5, 0.04, 5, false), barkMat);
      group.add(aerial);
    }
  }
  branchTips.push(new THREE.Vector3(forkPt.x, height * 1.02, forkPt.z));

  const leafTex = kind === 'gulmohar' ? textures.leafGulmohar : textures.leafGreen;
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });

  // Layered crossed foliage spray cards for full organic silhouette at high FPS
  const cardGeo = new THREE.PlaneGeometry(3.1, 2.7);
  for (const tip of branchTips) {
    const cardsHere = 4;
    for (let c = 0; c < cardsHere; c++) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set(
        tip.x + (rng() - 0.5) * 1.4,
        tip.y + (rng() - 0.4) * 1.0,
        tip.z + (rng() - 0.5) * 1.4
      );
      card.rotation.set(
        (rng() - 0.5) * 0.8,
        (c / cardsHere) * Math.PI + rng() * 0.4,
        (rng() - 0.5) * 0.35
      );
      const s = 0.82 + rng() * 0.48;
      card.scale.setScalar(s);
      group.add(card);
    }
  }

  return group;
}

export function createMarketStall(textures: TextureLibrary, seed: number): THREE.Group {
  const rng = (() => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlanks,
    color: 0xa6835d,
    roughness: 0.92,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x383430, roughness: 0.55, metalness: 0.65 });
  const awningTex = textures.awnings[Math.floor(rng() * textures.awnings.length)];
  const awningMat = new THREE.MeshStandardMaterial({
    map: awningTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  // Wooden pushcart deck (thela)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 2.35), woodMat);
  deck.position.y = 0.86;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Side crate rails
  for (const sx of [-0.68, 0.68]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 2.35), woodMat);
    rail.position.set(sx, 0.98, 0);
    group.add(rail);
  }
  for (const sz of [-1.14, 1.14]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.2, 0.08), woodMat);
    rail.position.set(0, 0.98, sz);
    group.add(rail);
  }

  // Spoked wooden wheels on axle
  for (const sx of [-0.74, 0.74]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 12), ironMat);
    w.rotation.y = Math.PI / 2;
    w.position.set(sx, 0.4, 0);
    group.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), woodMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(sx, 0.4, 0);
    group.add(hub);
    for (let k = 0; k < 4; k++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), woodMat);
      sp.position.set(sx, 0.4, 0);
      sp.rotation.x = (k / 4) * Math.PI;
      group.add(sp);
    }
  }
  // Support legs
  for (const sz of [-0.92, 0.92]) {
    for (const sx of [-0.54, 0.54]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), woodMat);
      leg.position.set(sx, 0.41, sz);
      group.add(leg);
    }
  }

  // Canopy poles & tilted striped tarpaulin awning
  for (const sz of [-1.05, 1.05]) {
    for (const sx of [-0.62, 0.62]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.032, sx < 0 ? 1.55 : 1.72, 6),
        woodMat
      );
      pole.position.set(sx, sx < 0 ? 1.72 : 1.8, sz);
      group.add(pole);
    }
  }
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.75), awningMat);
  awning.position.set(0, 2.58, 0);
  awning.rotation.x = -Math.PI / 2;
  awning.rotation.y = 0.14;
  awning.castShadow = true;
  group.add(awning);

  // Stacked produce mounds (oranges, mangoes, tomatoes, greens, marigolds, brass urns)
  const produceColors = [0xf59e0b, 0xdc2626, 0xeab308, 0x3b8c2a, 0xf97316, 0x7c2d12];
  const pileGeo = new THREE.SphereGeometry(0.11, 7, 6);
  for (let i = 0; i < 4; i++) {
    const col = produceColors[Math.floor(rng() * produceColors.length)];
    const pMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 });
    const baseZ = -0.78 + i * 0.52;
    for (let j = 0; j < 7; j++) {
      const item = new THREE.Mesh(pileGeo, pMat);
      const layer = j >= 4 ? 1 : 0;
      item.position.set(
        ((j % 2) - 0.5) * 0.28 + (rng() - 0.5) * 0.28,
        1.0 + layer * 0.14,
        baseZ + ((j % 3) - 1) * 0.12
      );
      item.scale.setScalar(0.85 + rng() * 0.4);
      group.add(item);
    }
  }

  return group;
}

export function createShopBuilding(
  textures: TextureLibrary,
  opts: {
    width: number;
    depth: number;
    floors: number;
    shopIdx: number;
    side: -1 | 1; // -1 = left (-X), +1 = right (+X)
    seed: number;
  }
): THREE.Group {
  const rng = (() => {
    let s = opts.seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();

  const wallPalette = [
    0xd6a77a, // warm sandstone ochre
    0xc47d5e, // weathered terracotta
    0xd9c7a6, // faded lime cream
    0x6d938c, // vintage coastal teal
    0xc98c84, // dusty Mumbai rose
    0x9ba9b5, // colonial faded slate-blue
    0xd4b45c, // mustard limewash
  ];
  const wallColor = wallPalette[Math.floor(rng() * wallPalette.length)];
  const floorH = 3.25;
  const totalH = opts.floors * floorH;
  const facing = -opts.side; // facade normal points toward road center (x = 0)

  const group = new THREE.Group();

  const plasterTex = rng() > 0.45 ? textures.plasterBroken : textures.plasterPainted;
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: wallColor,
    roughness: 0.9,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe3d6c1,
    roughness: 0.85,
  });
  const shutterWoodMat = new THREE.MeshStandardMaterial({
    color: rng() > 0.5 ? 0x2f5a4f : 0x5c3c28,
    roughness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262524,
    roughness: 0.55,
    metalness: 0.72,
  });

  // Main solid building volume (street-facing wall sits at local x = 0!)
  const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(opts.depth, totalH, opts.width),
    wallMat
  );
  bodyMesh.position.set(opts.side * opts.depth * 0.5, totalH * 0.5, 0);
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Rooftop cornice parapet
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(opts.depth + 0.35, 0.52, opts.width + 0.1),
    trimMat
  );
  parapet.position.set(opts.side * opts.depth * 0.5 + facing * 0.12, totalH + 0.18, 0);
  group.add(parapet);

  // Ground-floor shop opening with warm glowing interior or rolled shutter
  const shopOpenW = opts.width * 0.78;
  const shopOpenH = 2.6;
  const isWarmOpen = rng() > 0.22;
  const bayMat = isWarmOpen
    ? new THREE.MeshStandardMaterial({
        color: 0x2e2116,
        emissive: 0xffb35c,
        emissiveIntensity: 0.38,
        roughness: 0.9,
      })
    : new THREE.MeshStandardMaterial({
        map: textures.shutter,
        roughness: 0.62,
        metalness: 0.55,
      });
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(shopOpenW, shopOpenH), bayMat);
  bay.position.set(facing * 0.05, shopOpenH * 0.5 + 0.16, 0);
  bay.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  group.add(bay);

  // Rolled shutter box lintel
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, shopOpenW + 0.24), trimMat);
  lintel.position.set(facing * 0.12, 2.86, 0);
  group.add(lintel);

  // Painted Hindi Devanagari signboard!
  const boardTex = textures.shopBoards[opts.shopIdx % textures.shopBoards.length];
  const boardW = Math.min(opts.width * 0.88, 6.4);
  const boardH = boardW * 0.25;
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, boardH + 0.12, boardW + 0.12),
    ironMat
  );
  boardFrame.position.set(facing * 0.22, 3.65, 0);
  group.add(boardFrame);

  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.58,
      metalness: 0.05,
    })
  );
  boardFace.position.set(facing * 0.29, 3.65, 0);
  boardFace.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  group.add(boardFace);

  // Cantilevered shop awning (striped canvas OR corrugated tin!)
  const awningW = opts.width * 0.92;
  const awningDepth = 2.05 + rng() * 0.45;
  const awningMat =
    rng() > 0.42
      ? new THREE.MeshStandardMaterial({
          map: textures.awnings[Math.floor(rng() * textures.awnings.length)],
          roughness: 0.88,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          map: textures.corrugated,
          roughness: 0.62,
          metalness: 0.5,
          side: THREE.DoubleSide,
        });
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(awningDepth, awningW), awningMat);
  awning.position.set(facing * (awningDepth * 0.48), 2.75, 0);
  awning.rotation.x = -Math.PI / 2;
  awning.rotation.y = facing * 0.24;
  group.add(awning);

  // Upper floor balconies, wrought-iron railings, louvered wooden shutters, and laundry!
  for (let f = 1; f < opts.floors; f++) {
    const fy = f * floorH + 0.16;

    // Horizontal floor slab molding
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, opts.width + 0.08), trimMat);
    belt.position.set(facing * 0.12, fy, 0);
    group.add(belt);

    // Projecting balcony on alternate/most upper floors
    if (rng() > 0.18) {
      const balW = opts.width * (0.62 + rng() * 0.26);
      const balD = 1.15;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(balD, 0.16, balW), trimMat);
      slab.position.set(facing * (balD * 0.5), fy + 0.08, 0);
      group.add(slab);

      // Top iron handrail
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, balW), ironMat);
      railTop.position.set(facing * (balD - 0.06), fy + 1.04, 0);
      group.add(railTop);

      // Vertical wrought-iron balusters
      const balCount = Math.max(4, Math.floor(balW / 0.55));
      for (let b = 0; b <= balCount; b++) {
        const bz = -balW * 0.5 + (b / balCount) * balW;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.96, 0.036), ironMat);
        post.position.set(facing * (balD - 0.06), fy + 0.56, bz);
        group.add(post);
      }
      // Side returns of railing
      for (const endZ of [-balW * 0.5, balW * 0.5]) {
        const ret = new THREE.Mesh(new THREE.BoxGeometry(balD, 0.06, 0.06), ironMat);
        ret.position.set(facing * (balD * 0.5), fy + 1.04, endZ);
        group.add(ret);
      }

      // Subtle cotton laundry hanging over a few balconies
      if (rng() > 0.62) {
        const clothPalette = [0xe8d8c4, 0xc75c46, 0x3b6c80, 0xd4a442];
        for (let cl = 0; cl < 2; cl++) {
          const cloth = new THREE.Mesh(
            new THREE.BoxGeometry(0.04, 0.55 + rng() * 0.25, 0.68),
            new THREE.MeshStandardMaterial({
              color: clothPalette[Math.floor(rng() * clothPalette.length)],
              roughness: 0.95,
            })
          );
          cloth.position.set(facing * (balD + 0.03), fy + 0.72, -balW * 0.22 + cl * 1.15);
          group.add(cloth);
        }
      }
    }

    // Louvered wooden windows with warm interior glint
    const winCount = opts.width > 7.5 ? 2 : 1;
    for (let w = 0; w < winCount; w++) {
      const wz = winCount === 1 ? 0 : (w === 0 ? -opts.width * 0.24 : opts.width * 0.24);
      const winMat = new THREE.MeshStandardMaterial({
        color: 0x26201a,
        emissive: rng() > 0.55 ? 0xf5b062 : 0x000000,
        emissiveIntensity: 0.22,
        roughness: 0.65,
      });
      const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.65), winMat);
      winPane.position.set(facing * 0.05, fy + 1.38, wz);
      winPane.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(winPane);

      // Pair of louvered wooden shutters
      for (const sSide of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.68, 0.42), shutterWoodMat);
        sh.position.set(facing * 0.14, fy + 1.38, wz + sSide * 0.78);
        sh.rotation.y = sSide * (0.28 + rng() * 0.3);
        group.add(sh);
      }
    }
  }

  return group;
}

export function createTrafficVehicle(
  textures: TextureLibrary,
  kind: 'taxi' | 'scooter' | 'auto',
  seed: number
): TrafficRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  let radiusX = 0.78;
  let radiusZ = 1.45;

  if (kind === 'auto') {
    const rig = createAutoRickshaw(textures, 0xe8b20e, 0x1e2022);
    rig.driverFigure.visible = true;
    root.add(rig.root);
    wheels.push(rig.frontWheel, rig.rearWheelL, rig.rearWheelR);
    radiusX = 0.72;
    radiusZ = 1.3;
  } else if (kind === 'taxi') {
    // Iconic Mumbai black-and-yellow kaali-peeli sedan (real rounded profile, zero brands!)
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: 0x17181a,
      roughness: 0.32,
      metalness: 0.4,
      clearcoat: 0.75,
    });
    const yellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2b91b,
      roughness: 0.3,
      metalness: 0.15,
      clearcoat: 0.8,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x26323d,
      roughness: 0.15,
      metalness: 0.7,
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.2, metalness: 0.92 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.4),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.55, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.58, 3.88), blackMat);
    lowerBody.position.y = 0.62;
    lowerBody.castShadow = true;
    root.add(lowerBody);

    const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 2.05), yellowMat);
    upperCabin.position.set(0, 1.14, 0.1);
    upperCabin.castShadow = true;
    root.add(upperCabin);

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.38, 1.85), glassMat);
    winBand.position.set(0, 1.11, 0.1);
    root.add(winBand);

    // Chrome bumpers
    for (const sz of [-1.98, 1.98]) {
      const bump = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.11, 0.12), chromeMat);
      bump.position.set(0, 0.42, sz);
      root.add(bump);
    }

    // Headlights & tail lights
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffcf70, emissiveIntensity: 1.2 });
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xaa2020, emissive: 0xff2211, emissiveIntensity: 0.7 });
    for (const sx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.68, -1.94);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.05), tlMat);
      tl.position.set(sx, 0.68, 1.94);
      root.add(tl);
    }

    // Roof yellow taxi lamp
    const taxiLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.13, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfff2a8, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
    );
    taxiLamp.position.set(0, 1.46, -0.1);
    root.add(taxiLamp);

    const wOffsets: [number, number][] = [
      [-0.82, -1.24],
      [0.82, -1.24],
      [-0.82, 1.24],
      [0.82, 1.24],
    ];
    for (const [wx, wz] of wOffsets) {
      const w = makeWheel(0.32, 0.2, 0xdedad0);
      w.position.set(wx, 0.32, wz);
      root.add(w);
      wheels.push(w);
    }
    radiusX = 0.92;
    radiusZ = 2.02;
  } else {
    // Classic step-through scooter + helmeted rider
    const scooterPalette = [0x2a6a6f, 0x9c3d2a, 0x45608a, 0xd4c8b0, 0x5c422c];
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: scooterPalette[seed % scooterPalette.length],
      roughness: 0.32,
      metalness: 0.3,
      clearcoat: 0.7,
    });
    const wF = makeWheel(0.22, 0.1);
    wF.position.set(0, 0.22, -0.62);
    root.add(wF);
    const wR = makeWheel(0.22, 0.1);
    wR.position.set(0, 0.22, 0.56);
    root.add(wR);
    wheels.push(wF, wR);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.16), bodyMat);
    shield.position.set(0, 0.62, -0.45);
    shield.rotation.x = 0.18;
    root.add(shield);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.78), new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.85 }));
    deck.position.set(0, 0.28, -0.02);
    root.add(deck);

    const seatPod = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.68), bodyMat);
    seatPod.position.set(0, 0.52, 0.42);
    root.add(seatPod);

    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.85, roughness: 0.25 }));
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.98, -0.38);
    root.add(hbar);

    // Rider
    const rider = createPerson(seed + 17);
    rider.root.position.set(0, -0.02, 0.14);
    rider.legL.rotation.x = 0.9;
    rider.legR.rotation.x = 0.9;
    rider.armL.rotation.x = 1.05;
    rider.armR.rotation.x = 1.05;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.2 })
    );
    helmet.position.set(0, 0.74, 0.0);
    rider.torso.add(helmet);
    root.add(rider.root);

    radiusX = 0.44;
    radiusZ = 0.82;
  }

  return {
    root,
    wheels,
    kind,
    laneX: 0,
    z: 0,
    dir: -1,
    speed: 6,
    radiusX,
    radiusZ,
  };
}
