import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { createDriverCockpit, type DriverCockpitRig } from './driverSeat';

export interface AutoRickshawRig {
  root: THREE.Group;
  body: THREE.Group;
  frontFork: THREE.Group;
  frontWheel: THREE.Group;
  rearWheelL: THREE.Group;
  rearWheelR: THREE.Group;
  cockpit: DriverCockpitRig;
  driverFigure: THREE.Group;
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeam: THREE.Group;
}

export function createAutoWheel(radius: number, width: number, rimColor = 0xd9d3c6): THREE.Group {
  const g = new THREE.Group();
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x181716,
    roughness: 0.94,
    metalness: 0.03,
  });
  const sidewallMat = new THREE.MeshStandardMaterial({
    color: 0x242220,
    roughness: 0.88,
    metalness: 0.02,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.3,
    metalness: 0.84,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x7c7870,
    roughness: 0.32,
    metalness: 0.9,
  });

  // Sculpted Lathe profile for authentic rounded motorcycle/rickshaw rubber tyre
  const rOut = radius;
  const rRim = radius * 0.54;
  const hw = width * 0.5;
  const pts = [
    new THREE.Vector2(rRim, -hw * 0.65),
    new THREE.Vector2(rRim + (rOut - rRim) * 0.45, -hw * 0.98),
    new THREE.Vector2(rOut - 0.015, -hw * 0.72),
    new THREE.Vector2(rOut, 0),
    new THREE.Vector2(rOut - 0.015, hw * 0.72),
    new THREE.Vector2(rRim + (rOut - rRim) * 0.45, hw * 0.98),
    new THREE.Vector2(rRim, hw * 0.65),
  ];
  const tyreGeo = new THREE.LatheGeometry(pts, 20);
  tyreGeo.rotateZ(Math.PI / 2);
  const tyre = new THREE.Mesh(tyreGeo, tyreMat);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  g.add(tyre);

  // Inner tread rib ring for visual realism
  const tread = new THREE.Mesh(
    new THREE.TorusGeometry(rOut * 0.97, 0.012, 6, 20),
    sidewallMat
  );
  tread.rotation.y = Math.PI / 2;
  g.add(tread);

  // Pressed steel dish wheel rim
  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 1.03, rRim * 1.03, width * 0.52, 16),
    rimMat
  );
  dish.rotation.z = Math.PI / 2;
  g.add(dish);

  // Center brake drum & greased axle cap
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 0.55, rRim * 0.62, width * 0.68, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 0.48, metalness: 0.72 })
  );
  drum.rotation.z = Math.PI / 2;
  g.add(drum);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(rRim * 0.24, rRim * 0.27, width * 0.86, 10),
    new THREE.MeshStandardMaterial({ color: 0x22211f, roughness: 0.42, metalness: 0.78 })
  );
  cap.rotation.z = Math.PI / 2;
  g.add(cap);

  // 5 lug bolts + ventilation slots so wheel rotation reads unmistakably
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, width * 0.74, 6),
      boltMat
    );
    lug.rotation.z = Math.PI / 2;
    lug.position.set(0, Math.cos(a) * rRim * 0.42, Math.sin(a) * rRim * 0.42);
    g.add(lug);
  }

  return g;
}

export function createAutoRickshawModel(
  textures: TextureLibrary,
  yellowHex = 0xf0b508,
  blackHex = 0x17181a,
  isPlayer = true
): AutoRickshawRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const blackSteelMat = new THREE.MeshPhysicalMaterial({
    color: blackHex,
    roughness: 0.34,
    metalness: 0.42,
    clearcoat: 0.72,
    clearcoatRoughness: 0.26,
  });
  const yellowPaintMat = new THREE.MeshPhysicalMaterial({
    color: yellowHex,
    roughness: 0.34,
    metalness: 0.14,
    clearcoat: 0.78,
    clearcoatRoughness: 0.28,
  });
  const canvasRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b18,
    roughness: 0.94,
    metalness: 0.04,
  });
  const canvasTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2b2622,
    roughness: 0.88,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdedbd2,
    roughness: 0.16,
    metalness: 0.96,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x282b2f,
    roughness: 0.52,
    metalness: 0.72,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x181716,
    roughness: 0.92,
    metalness: 0.02,
  });
  const seatVinylMat = new THREE.MeshStandardMaterial({
    color: 0x2e231c,
    roughness: 0.62,
    metalness: 0.08,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x8f1515,
    emissive: 0xff2211,
    emissiveIntensity: 0.6,
    roughness: 0.18,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: 0xffcc66,
    emissiveIntensity: 1.5,
    roughness: 0.1,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.6,
    roughness: 0.24,
  });

  // Soft contact shadow directly grounded on asphalt
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.18, 3.45),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  root.add(shadow);

  // 1. Extruded lower chassis tub & tapered nose floor (real curved silhouette!)
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.62, -1.16);
  floorShape.lineTo(0.62, -1.16);
  floorShape.quadraticCurveTo(0.66, -0.35, 0.64, 0.25);
  floorShape.quadraticCurveTo(0.58, 0.95, 0.24, 1.24);
  floorShape.lineTo(-0.24, 1.24);
  floorShape.quadraticCurveTo(-0.58, 0.95, -0.64, 0.25);
  floorShape.quadraticCurveTo(-0.66, -0.35, -0.62, -1.16);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, darkMetalMat);
  floorMesh.position.y = 0.31;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  body.add(floorMesh);

  // Ribbed black rubber floor mat inside passenger & driver footwells
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.02, 1.38), rubberMat);
  matMesh.position.set(0, 0.435, -0.05);
  body.add(matMesh);

  // 2. Real sculpted black-and-yellow side body shell (rear tub -> doorway cutout -> curved front apron!)
  const rearLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.36, 0.98),
    blackSteelMat
  );
  rearLower.position.set(0, 0.56, 0.72);
  rearLower.castShadow = true;
  rearLower.receiveShadow = true;
  body.add(rearLower);

  // Rounded rear deck shape using ExtrudeGeometry for smooth classic curves!
  const rearUpperShape = new THREE.Shape();
  rearUpperShape.moveTo(-0.66, 0);
  rearUpperShape.lineTo(0.66, 0);
  rearUpperShape.quadraticCurveTo(0.68, 0.36, 0.58, 0.42);
  rearUpperShape.lineTo(-0.58, 0.42);
  rearUpperShape.quadraticCurveTo(-0.68, 0.36, -0.66, 0);
  rearUpperShape.closePath();
  const rearUpperGeo = new THREE.ExtrudeGeometry(rearUpperShape, {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  const rearUpper = new THREE.Mesh(rearUpperGeo, yellowPaintMat);
  rearUpper.position.set(0, 0.72, 0.28);
  rearUpper.castShadow = true;
  rearUpper.receiveShadow = true;
  body.add(rearUpper);

  // Decorative hand-painted green-and-gold Mumbai pinstripe around yellow rear tub + back accent strip
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x165b33, roughness: 0.42 });
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.036, 0.96), stripeMat);
  rearStripe.position.set(0, 0.75, 0.72);
  body.add(rearStripe);

  const rearBackStripe = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.042, 0.04), stripeMat);
  rearBackStripe.position.set(0, 0.78, 1.22);
  body.add(rearBackStripe);
  const rearBackStripeTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.024, 0.03), darkMetalMat);
  rearBackStripeTop.position.set(0, 1.07, 1.215);
  body.add(rearBackStripeTop);
  for (const sx of [-0.46, 0.46]) {
    const refMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.3 });
    const refl = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), refMat);
    refl.position.set(sx, 0.78, 1.245);
    body.add(refl);
  }

  // Rear engine bay hatch panel + recessed louver vents
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.05), blackSteelMat);
  hatch.position.set(0, 0.55, 1.22);
  body.add(hatch);
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, 0.055), darkMetalMat);
    slat.position.set(0, 0.44 + i * 0.056, 1.245);
    slat.rotation.x = -0.38;
    body.add(slat);
  }
  // Chrome engine latch handle
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.045), chromeMat);
  latch.position.set(0, 0.71, 1.245);
  body.add(latch);

  // Side flared rear mudguards, rubber mudflaps & passenger chrome grab rails
  for (const side of [-1, 1]) {
    const archGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16, 1, false, 0, Math.PI);
    const fender = new THREE.Mesh(archGeo, blackSteelMat);
    fender.rotation.z = Math.PI / 2;
    fender.position.set(side * 0.63, 0.35, 0.68);
    fender.castShadow = true;
    body.add(fender);

    // Flared yellow accent lip on top of fender
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.56), yellowPaintMat);
    lip.position.set(side * 0.73, 0.69, 0.68);
    body.add(lip);

    // Hanging rubber mudflap behind each rear tyre
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.02), rubberMat);
    flap.position.set(side * 0.63, 0.22, 1.03);
    flap.rotation.x = 0.08;
    body.add(flap);

    // Subtle diagonal side boarding panel
    const sideStrut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.14), yellowPaintMat);
    sideStrut.position.set(side * 0.64, 0.69, 0.26);
    body.add(sideStrut);

    const lowerSill = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.96), yellowPaintMat);
    lowerSill.position.set(side * 0.63, 0.41, -0.18);
    body.add(lowerSill);

    // Chrome passenger side guard rails
    const grabCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.67, 1.06, 0.36),
      new THREE.Vector3(side * 0.68, 1.09, -0.05),
      new THREE.Vector3(side * 0.65, 0.88, -0.44),
    ]);
    const grab = new THREE.Mesh(new THREE.TubeGeometry(grabCurve, 12, 0.017, 6, false), chromeMat);
    body.add(grab);

    // Lower side foot-bar rail
    const lowBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 6), chromeMat);
    lowBar.rotation.x = Math.PI / 2;
    lowBar.position.set(side * 0.68, 0.47, -0.06);
    body.add(lowBar);
  }

  // 3. Sculpted classic curved front nose cone (black lower apron + golden yellow upper cowl!)
  const noseBlack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.59, 0.36, 20, 1, false, Math.PI * 0.5, Math.PI),
    blackSteelMat
  );
  noseBlack.position.set(0, 0.55, -0.78);
  noseBlack.scale.set(1.12, 1.0, 0.92);
  noseBlack.castShadow = true;
  noseBlack.receiveShadow = true;
  body.add(noseBlack);

  const noseYellow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.54, 0.35, 20, 1, false, Math.PI * 0.5, Math.PI),
    yellowPaintMat
  );
  noseYellow.position.set(0, 0.9, -0.78);
  noseYellow.scale.set(1.11, 1.0, 0.9);
  noseYellow.castShadow = true;
  body.add(noseYellow);

  const noseStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.036, 20, 1, true, Math.PI * 0.5, Math.PI),
    stripeMat
  );
  noseStripe.position.set(0, 0.73, -0.78);
  noseStripe.scale.set(1.115, 1.0, 0.915);
  body.add(noseStripe);

  // Curved front crash bumper with vertical rubber overriders
  const bumperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 0.43, -0.92),
    new THREE.Vector3(-0.46, 0.43, -1.28),
    new THREE.Vector3(0, 0.43, -1.36),
    new THREE.Vector3(0.46, 0.43, -1.28),
    new THREE.Vector3(0.66, 0.43, -0.92),
  ]);
  const frontBumper = new THREE.Mesh(new THREE.TubeGeometry(bumperCurve, 20, 0.025, 8, false), chromeMat);
  frontBumper.castShadow = true;
  body.add(frontBumper);
  for (const sx of [-0.36, 0.36]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), rubberMat);
    pad.position.set(sx, 0.43, -1.31);
    body.add(pad);
  }

  // Rear chrome crash bumper bar
  const rearBumpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.69, 0.44, 1.1),
    new THREE.Vector3(-0.56, 0.44, 1.33),
    new THREE.Vector3(0.56, 0.44, 1.33),
    new THREE.Vector3(0.69, 0.44, 1.1),
  ]);
  body.add(new THREE.Mesh(new THREE.TubeGeometry(rearBumpCurve, 16, 0.024, 8, false), chromeMat));

  // Headlamp bezel + parabolic chrome reflector + glass dome
  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.13, 18), chromeMat);
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.72, -1.29);
  body.add(hlHousing);

  const hlLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    headlightMat
  );
  hlLens.rotation.x = -Math.PI / 2;
  hlLens.position.set(0, 0.72, -1.34);
  body.add(hlLens);

  // Soft volumetric headlight cone + halo (hidden in SUN, glowing in FOG & RAIN!)
  const headlightBeam = new THREE.Group();
  headlightBeam.visible = false;
  const coneCanvas = document.createElement('canvas');
  coneCanvas.width = 128;
  coneCanvas.height = 256;
  const cCtx = coneCanvas.getContext('2d')!;
  const cg = cCtx.createLinearGradient(0, 0, 0, 256);
  cg.addColorStop(0, 'rgba(255, 234, 178, 0.62)');
  cg.addColorStop(0.38, 'rgba(255, 214, 134, 0.24)');
  cg.addColorStop(1, 'rgba(255, 200, 110, 0)');
  cCtx.fillStyle = cg;
  cCtx.beginPath();
  cCtx.moveTo(52, 0);
  cCtx.lineTo(76, 0);
  cCtx.lineTo(126, 256);
  cCtx.lineTo(2, 256);
  cCtx.closePath();
  cCtx.fill();
  const coneTex = new THREE.CanvasTexture(coneCanvas);
  coneTex.colorSpace = THREE.SRGBColorSpace;
  const coneMat = new THREE.MeshBasicMaterial({
    map: coneTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 15.0), coneMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.56, -8.8);
  headlightBeam.add(beamPlane);

  const hlHalo = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffe29e,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  hlHalo.position.set(0, 0.72, -1.42);
  hlHalo.rotation.y = Math.PI;
  headlightBeam.add(hlHalo);
  body.add(headlightBeam);

  // Twin front amber indicators & rear brake/turn lamp clusters
  for (const side of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.078, 0.04), chromeMat);
    bezel.position.set(side * 0.46, 0.75, -1.16);
    body.add(bezel);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.06, 0.045), amberMat);
    ind.position.set(side * 0.46, 0.75, -1.18);
    body.add(ind);

    // Rear housing + brake lamp + amber blinker
    const rHousing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.04), darkMetalMat);
    rHousing.position.set(side * 0.48, 0.62, 1.24);
    body.add(rHousing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.048), brakeLightMat);
    tail.position.set(side * 0.43, 0.62, 1.255);
    body.add(tail);
    const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.048), amberMat);
    rInd.position.set(side * 0.58, 0.62, 1.255);
    body.add(rInd);
  }

  // Painted yellow Mumbai number plates (MH 01 TA 4092)
  const plateF = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.115),
    new THREE.MeshStandardMaterial({ map: textures.plateFront, roughness: 0.52 })
  );
  plateF.position.set(0, 0.52, -1.32);
  plateF.rotation.y = Math.PI;
  body.add(plateF);

  const plateR = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.125),
    new THREE.MeshStandardMaterial({ map: textures.plateRear, roughness: 0.52 })
  );
  plateR.position.set(0, 0.9, 1.24);
  body.add(plateR);

  // Subtle decorative exhaust muffler underneath left rear
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 10), darkMetalMat);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(-0.34, 0.28, 0.95);
  body.add(muffler);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), chromeMat);
  pipe.rotation.x = Math.PI / 2;
  pipe.position.set(-0.34, 0.26, 1.22);
  body.add(pipe);

  // 4. Ribbed arched black canvas canopy roof (authentic stitched hoop ribs!)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.64, 0);
  roofShape.quadraticCurveTo(-0.63, 0.21, 0, 0.25);
  roofShape.quadraticCurveTo(0.63, 0.21, 0.64, 0);
  roofShape.lineTo(0.585, -0.015);
  roofShape.quadraticCurveTo(0.575, 0.16, 0, 0.195);
  roofShape.quadraticCurveTo(-0.575, 0.16, -0.585, -0.015);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.96,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  const roofMesh = new THREE.Mesh(roofGeo, canvasRoofMat);
  roofMesh.position.set(0, 1.69, -0.78);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  body.add(roofMesh);

  // External stitched canopy hoop seam ribs!
  for (const rz of [-0.52, 0.12, 0.72, 1.08]) {
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.64, 1.71, rz),
      new THREE.Vector3(-0.42, 1.88, rz),
      new THREE.Vector3(0, 1.96, rz),
      new THREE.Vector3(0.42, 1.88, rz),
      new THREE.Vector3(0.64, 1.71, rz),
    ]);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.016, 6, false), canvasTrimMat));
  }

  // Rear canvas curtain panel + dark smoked clear vinyl back window + stitched edge seams
  const rearCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.66, 0.05), canvasRoofMat);
  rearCurtain.position.set(0, 1.4, 1.14);
  rearCurtain.castShadow = true;
  body.add(rearCurtain);

  for (const sz of [-0.46, 0.46]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.64, 0.058), canvasTrimMat);
    seam.position.set(sz, 1.4, 1.142);
    body.add(seam);
  }
  const rearWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.06), rubberMat);
  rearWinFrame.position.set(0, 1.43, 1.145);
  body.add(rearWinFrame);
  const rearWinGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.26),
    new THREE.MeshPhysicalMaterial({
      color: 0x20272c,
      roughness: 0.08,
      metalness: 0.65,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    })
  );
  rearWinGlass.position.set(0, 1.43, 1.18);
  body.add(rearWinGlass);
  // Subtle diagonal sky reflection stripe across rear glass
  const glare = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.34),
    new THREE.MeshBasicMaterial({ color: 0xf7e1b8, transparent: true, opacity: 0.14, depthWrite: false })
  );
  glare.position.set(-0.1, 1.43, 1.184);
  glare.rotation.z = -0.45;
  body.add(glare);

  // Rear canopy support tubes
  for (const side of [-1, 1]) {
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 8), darkMetalMat);
    rp.position.set(side * 0.6, 1.38, 1.06);
    body.add(rp);
    const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.72, 8), darkMetalMat);
    mp.position.set(side * 0.6, 1.38, 0.24);
    body.add(mp);
  }

  // Passenger rear bench (ribbed dark vinyl cushion & backrest)
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.17, 0.48), seatVinylMat);
  benchSeat.position.set(0, 0.76, 0.68);
  body.add(benchSeat);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.12), seatVinylMat);
  benchBack.position.set(0, 1.05, 0.96);
  benchBack.rotation.x = -0.1;
  body.add(benchBack);
  // Subtle pleated vinyl cushion ribs
  for (let i = -3; i <= 3; i++) {
    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.45), rubberMat);
    pleat.position.set(i * 0.155, 0.845, 0.68);
    body.add(pleat);
  }

  // 5. Attach the Driver's Seat / Cockpit Specialist Module!
  const cockpit = createDriverCockpit(textures, yellowPaintMat, blackSteelMat, chromeMat, darkMetalMat, seatVinylMat);
  body.add(cockpit.group);

  // 6. Front Steering Fork, Suspension Spring, Flared Yellow Mudguard & Single Front Wheel
  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0.285, -1.06);
  const frontWheel = createAutoWheel(0.285, 0.16);
  frontFork.add(frontWheel);

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.325, 0.325, 0.22, 16, 1, false, 0, Math.PI * 0.92),
    yellowPaintMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.rotation.x = -0.35;
  frontFender.position.set(0, 0.04, 0);
  frontFender.castShadow = true;
  frontFork.add(frontFender);

  // Front fork stanchion + visible coil shock spring
  const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.48, 8), darkMetalMat);
  stanchion.position.set(0.095, 0.22, 0.02);
  frontFork.add(stanchion);
  const spring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.16, 10, 4, true),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.5 })
  );
  spring.position.set(-0.085, 0.16, 0.02);
  frontFork.add(spring);
  root.add(frontFork);

  // 7. Twin Rear Wheels
  const rearWheelL = createAutoWheel(0.285, 0.17);
  rearWheelL.position.set(-0.62, 0.285, 0.68);
  root.add(rearWheelL);

  const rearWheelR = createAutoWheel(0.285, 0.17);
  rearWheelR.position.set(0.62, 0.285, 0.68);
  root.add(rearWheelR);

  // 8. Seated Driver Figure (hidden in View 2 driver's seat!)
  const driverFigure = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0xcab693 : 0x5c768d, roughness: 0.86 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x353b45, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8f593b, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 });

  const dTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.31, 6, 10), shirtMat);
  dTorso.position.set(0, 1.09, -0.14);
  dTorso.rotation.x = 0.16;
  driverFigure.add(dTorso);
  // Khaki shirt collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 6, 10), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.31, -0.18);
  driverFigure.add(collar);

  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
  dHead.position.set(0, 1.44, -0.19);
  dHead.castShadow = true;
  driverFigure.add(dHead);

  const dHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.121, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  dHair.position.set(0, 1.46, -0.18);
  driverFigure.add(dHair);

  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.85 });
  for (const side of [-1, 1]) {
    // Upper thigh resting on driver saddle
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 4, 8), pantMat);
    thigh.rotation.x = Math.PI / 2 - 0.1;
    thigh.position.set(side * 0.11, 0.82, -0.32);
    driverFigure.add(thigh);

    // Lower calf angled straight down to ribbed floor mat
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 4, 8), pantMat);
    calf.rotation.x = -0.18;
    calf.position.set(side * 0.12, 0.63, -0.47);
    driverFigure.add(calf);

    // Grounded leather chappal/shoe on floor mat
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.2), shoeMat);
    shoe.position.set(side * 0.12, 0.465, -0.54);
    driverFigure.add(shoe);

    // Upper arm angled forward & down to elbow
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.21, 4, 8), shirtMat);
    upperArm.position.set(side * 0.22, 1.18, -0.25);
    upperArm.rotation.x = 0.62;
    upperArm.rotation.z = side * -0.14;
    driverFigure.add(upperArm);

    // Forearm bent forward to grip handlebar twist grip
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 4, 8), skinMat);
    forearm.position.set(side * 0.27, 1.07, -0.44);
    forearm.rotation.x = 1.32;
    forearm.rotation.z = side * -0.18;
    driverFigure.add(forearm);

    // Hand wrapping around handlebar grip
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 7, 6), skinMat);
    hand.position.set(side * 0.31, 1.03, -0.58);
    driverFigure.add(hand);
  }
  body.add(driverFigure);

  return {
    root,
    body,
    frontFork,
    frontWheel,
    rearWheelL,
    rearWheelR,
    cockpit,
    driverFigure,
    brakeLightMat,
    headlightMat,
    headlightBeam,
  };
}
