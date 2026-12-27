import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export interface DriverCockpitRig {
  group: THREE.Group;
  handlebar: THREE.Group;
  garland: THREE.Group;
  charm: THREE.Group;
  wiper: THREE.Group;
  speedoNeedle: THREE.Object3D;
  wsDropsMesh: THREE.Mesh;
}

export function createDriverCockpit(
  textures: TextureLibrary,
  yellowPaintMat: THREE.Material,
  blackSteelMat: THREE.Material,
  chromeMat: THREE.Material,
  darkMetalMat: THREE.Material,
  seatVinylMat: THREE.Material
): DriverCockpitRig {
  const group = new THREE.Group();

  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.94 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a12b, roughness: 0.26, metalness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef6fa,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    clearcoat: 1.0,
  });

  // Curved inner dashboard cowling & parcel shelf
  const dashMain = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.27, 0.28), blackSteelMat);
  dashMain.position.set(0, 0.96, -0.84);
  group.add(dashMain);

  const dashLip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.075, 0.34), yellowPaintMat);
  dashLip.position.set(0, 1.095, -0.9);
  group.add(dashLip);

  // Matte dark anti-glare ribbed rubber dash pad spanning parcel shelf so sun never blows it white
  const antiGlare = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.018, 0.25), rubberMat);
  antiGlare.position.set(0, 1.138, -0.86);
  group.add(antiGlare);

  // Small raised left-side storage tray border on dashboard
  const shelfMat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.16), darkMetalMat);
  shelfMat.position.set(-0.35, 1.148, -0.84);
  group.add(shelfMat);

  // Windshield steel pillars + rubber weatherstrip gasket
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.028, 0.68, 8), yellowPaintMat);
    pillar.position.set(side * 0.56, 1.4, -0.84);
    pillar.rotation.x = 0.22;
    pillar.castShadow = true;
    group.add(pillar);

    // Side-view mirrors mounted via dark bolted clamp brackets on outer pillar face
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.045), darkMetalMat);
    bracket.position.set(side * 0.585, 1.32, -0.825);
    group.add(bracket);
    const mirrorArm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 6), darkMetalMat);
    mirrorArm.rotation.z = Math.PI / 2;
    mirrorArm.position.set(side * 0.66, 1.32, -0.825);
    group.add(mirrorArm);

    const mirrorCup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.022, 14), blackSteelMat);
    mirrorCup.rotation.x = Math.PI / 2;
    mirrorCup.position.set(side * 0.74, 1.335, -0.805);
    group.add(mirrorCup);

    const mirrorFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.058, 14),
      new THREE.MeshStandardMaterial({ color: 0xd0dbe4, roughness: 0.08, metalness: 0.9 })
    );
    mirrorFace.position.set(side * 0.74, 1.335, -0.791);
    group.add(mirrorFace);
  }

  // Upper & lower black rubber windshield gasket rails
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.058, 0.058), rubberMat);
  wsTop.position.set(0, 1.72, -0.76);
  group.add(wsTop);
  const wsBot = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.046, 0.05), rubberMat);
  wsBot.position.set(0, 1.13, -0.9);
  group.add(wsBot);

  // Subtle green-tinted sun visor strip along the top inside glass edge
  const visorMat = new THREE.MeshBasicMaterial({
    color: 0x1e4d3a,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const visor = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.085), visorMat);
  visor.position.set(0, 1.67, -0.775);
  visor.rotation.x = -0.22;
  group.add(visor);

  // Clear laminated windshield glass
  const wsGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.59), glassMat);
  wsGlass.position.set(0, 1.425, -0.835);
  wsGlass.rotation.x = -0.22;
  wsGlass.renderOrder = 2;
  group.add(wsGlass);

  // Raindrops glass overlay plane (attached & shown strictly in RAIN look!)
  const wsDropsMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.58),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  wsDropsMesh.position.set(0, 1.425, -0.83);
  wsDropsMesh.rotation.x = -0.22;
  wsDropsMesh.renderOrder = 3;
  wsDropsMesh.visible = false;
  group.add(wsDropsMesh);

  // Articulated windshield wiper arm & blade + pivot cap
  const wiper = new THREE.Group();
  wiper.position.set(0, 1.155, -0.905);
  const wCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.03, 10), rubberMat);
  wCap.rotation.x = Math.PI / 2;
  wiper.add(wCap);
  const wArm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.012), darkMetalMat);
  wArm.position.set(0, 0.12, 0.01);
  wiper.add(wArm);
  const wBlade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.016), rubberMat);
  wBlade.position.set(0, 0.24, 0.018);
  wiper.add(wBlade);
  wiper.rotation.z = -0.58;
  group.add(wiper);

  // Dense lush marigold & jasmine toran garland across top rail (sways physically on turns!)
  const garland = new THREE.Group();
  garland.position.set(0, 1.695, -0.742);
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xc9520e, roughness: 0.92 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xc99210, roughness: 0.92 });
  const jasmineMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc2, roughness: 0.9 });
  const mangoLeafMat = new THREE.MeshStandardMaterial({ color: 0x204d1c, roughness: 0.88, side: THREE.DoubleSide });

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.015, -0.022, 0.008, -0.048);
  leafShape.quadraticCurveTo(0, -0.062, 0, -0.068);
  leafShape.quadraticCurveTo(0, -0.062, -0.008, -0.048);
  leafShape.quadraticCurveTo(-0.015, -0.022, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 5);

  const threadPts: THREE.Vector3[] = [];
  const beadCount = 35;
  for (let i = 0; i < beadCount; i++) {
    const t = i / (beadCount - 1);
    const x = (t - 0.5) * 0.96;
    const droop = Math.sin(t * Math.PI) * 0.072;
    threadPts.push(new THREE.Vector3(x, -droop - 0.008, 0.01));
    const mod = i % 5;
    if (mod === 0) {
      const leaf = new THREE.Mesh(leafGeo, mangoLeafMat);
      leaf.position.set(x, -droop - 0.01, 0.013);
      leaf.rotation.z = (t - 0.5) * -0.35 + (i % 2 === 0 ? 0.08 : -0.08);
      garland.add(leaf);
    }
    const r = mod === 3 ? 0.016 : 0.02;
    const mat = mod === 0 || mod === 2 ? orangeMat : mod === 3 ? jasmineMat : yellowMat;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 6), mat);
    bead.scale.set(1.1, 0.88, 0.95);
    bead.position.set(x, -droop - 0.009, 0.014);
    garland.add(bead);
  }
  const threadGeo = new THREE.BufferGeometry().setFromPoints(threadPts);
  garland.add(new THREE.Line(threadGeo, new THREE.LineBasicMaterial({ color: 0x5c1a14 })));
  group.add(garland);

  // Small antique bronze lotus charm dangling from center of garland (matte so it never blows out white!)
  const charm = new THREE.Group();
  charm.position.set(0, 1.61, -0.728);
  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.048, 4),
    new THREE.MeshBasicMaterial({ color: 0x7f1d1d })
  );
  string.position.y = -0.024;
  charm.add(string);
  const antiqueBronzeMat = new THREE.MeshStandardMaterial({ color: 0x9c6e22, roughness: 0.45, metalness: 0.72 });
  const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.009, 10), antiqueBronzeMat);
  pendant.rotation.x = Math.PI / 2;
  pendant.position.y = -0.052;
  charm.add(pendant);
  group.add(charm);

  // Central speedometer housing raised cleanly above bottom dock!
  const speedoRing = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.08, 0.05, 18), chromeMat);
  speedoRing.rotation.x = Math.PI * 0.38;
  speedoRing.position.set(0, 1.185, -0.775);
  group.add(speedoRing);

  const speedoFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.066, 18),
    new THREE.MeshBasicMaterial({ map: textures.speedoDial })
  );
  speedoFace.position.set(0, 1.204, -0.754);
  speedoFace.rotation.x = -Math.PI * 0.12;
  group.add(speedoFace);

  const speedoNeedle = new THREE.Group();
  speedoNeedle.position.set(0, 1.204, -0.748);
  speedoNeedle.rotation.x = -Math.PI * 0.12;
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.007, 0.05, 0.004),
    new THREE.MeshBasicMaterial({ color: 0xff4526 })
  );
  needle.position.y = 0.02;
  speedoNeedle.add(needle);
  const needleCap = new THREE.Mesh(new THREE.CircleGeometry(0.009, 8), brassMat);
  needleCap.position.z = 0.004;
  speedoNeedle.add(needleCap);
  group.add(speedoNeedle);

  // Iconic Mumbai black mechanical fare meter with solidly anchored red flag lever!
  const meterBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.135, 0.095), darkMetalMat);
  meterBody.position.set(0.37, 1.2, -0.77);
  group.add(meterBody);
  const meterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.198, 0.12),
    new THREE.MeshBasicMaterial({ map: textures.fareMeter })
  );
  meterFace.position.set(0.37, 1.2, -0.72);
  group.add(meterFace);
  // Solidly mounted pivot boss on right side of meter housing
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.482, 1.16, -0.74);
  const flagBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.036, 10), chromeMat);
  flagBoss.rotation.z = Math.PI / 2;
  flagPivot.add(flagBoss);
  flagPivot.rotation.z = -0.58;
  const flagRod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.115, 6), chromeMat);
  flagRod.position.set(0, 0.056, 0);
  flagPivot.add(flagRod);
  const flagTab = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.03, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.48 })
  );
  flagTab.position.set(0.022, 0.105, 0);
  flagPivot.add(flagTab);
  group.add(flagPivot);

  // Ignition key cylinder & small brass key fob on dashboard left
  const ignCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 10), chromeMat);
  ignCyl.rotation.x = Math.PI / 2;
  ignCyl.position.set(-0.22, 1.01, -0.7);
  group.add(ignCyl);
  const keyFob = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.008), brassMat);
  keyFob.position.set(-0.22, 0.975, -0.685);
  group.add(keyFob);

  // Curved steering handlebar assembly (pivots dynamically with steer angle!)
  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.99, -0.66);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.36, 10), darkMetalMat);
  column.position.set(0, -0.15, -0.02);
  column.rotation.x = -0.12;
  handlebar.add(column);

  // Molded handlebar clamp shroud
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.09), blackSteelMat);
  clamp.position.set(0, 0.035, 0.0);
  handlebar.add(clamp);

  // Chrome curved handlebar tube
  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 0.038, 0.1),
    new THREE.Vector3(-0.18, 0.055, -0.01),
    new THREE.Vector3(0.18, 0.055, -0.01),
    new THREE.Vector3(0.36, 0.038, 0.1),
  ]);
  handlebar.add(new THREE.Mesh(new THREE.TubeGeometry(barCurve, 16, 0.018, 8, false), chromeMat));

  // Rubber twist grips, brake/clutch levers & curved black cables!
  for (const side of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.135, 12), rubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.rotation.y = side * -0.35;
    grip.position.set(side * 0.32, 0.04, 0.075);
    handlebar.add(grip);

    const endCap = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), chromeMat);
    endCap.position.set(side * 0.38, 0.036, 0.1);
    handlebar.add(endCap);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.014, 0.02), chromeMat);
    lever.position.set(side * 0.25, 0.028, 0.02);
    handlebar.add(lever);

    // Dark control cable swooping toward dashboard
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.02, 0.01),
      new THREE.Vector3(side * 0.15, -0.06, -0.04),
      new THREE.Vector3(side * 0.06, -0.1, -0.09),
    ]);
    handlebar.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 8, 0.005, 5, false), rubberMat));
  }

  // Red horn push-button on left switch cluster
  const switchPod = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.05), darkMetalMat);
  switchPod.position.set(-0.22, 0.055, 0.02);
  handlebar.add(switchPod);
  const hornBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.015, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  hornBtn.rotation.x = Math.PI / 2;
  hornBtn.position.set(-0.22, 0.05, 0.05);
  handlebar.add(hornBtn);

  group.add(handlebar);

  // Driver saddle seat (seen slightly at bottom of side view & behind view)
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.36), seatVinylMat);
  seatBase.position.set(0, 0.74, -0.14);
  group.add(seatBase);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.085), seatVinylMat);
  seatBack.position.set(0, 0.96, 0.03);
  seatBack.rotation.x = -0.14;
  group.add(seatBack);

  return {
    group,
    handlebar,
    garland,
    charm,
    wiper,
    speedoNeedle,
    wsDropsMesh,
  };
}
