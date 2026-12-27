import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { createAutoRickshawModel, createAutoWheel } from './autoRickshaw';
import { createDetailedPerson } from './peopleAndAnimals';

export type TrafficKind = 'bus' | 'truck' | 'taxi' | 'scooter' | 'bike' | 'auto';

export interface TrafficRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  kind: TrafficKind;
  laneX: number;
  z: number;
  dir: 1 | -1; // -1 moves toward -Z (same direction as player), +1 oncoming (+Z)
  speed: number;
  radiusX: number;
  radiusZ: number;
}

function makeBusSignTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 46px "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeTruckBannerTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = '#fff9e6';
  ctx.font = 'bold 54px "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createTrafficVehicleModel(
  textures: TextureLibrary,
  kind: TrafficKind,
  seed: number
): TrafficRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  let radiusX = 0.85;
  let radiusZ = 1.65;

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9d7d0, roughness: 0.2, metalness: 0.92 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242629, roughness: 0.56, metalness: 0.68 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x243038, roughness: 0.14, metalness: 0.65, clearcoat: 0.9 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc864, emissiveIntensity: 1.4 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xff2211, emissiveIntensity: 0.85 });

  if (kind === 'auto') {
    const rig = createAutoRickshawModel(textures, 0xe8b00c, 0x1e2022, false);
    rig.driverFigure.visible = true;
    root.add(rig.root);
    wheels.push(rig.frontWheel, rig.rearWheelL, rig.rearWheelR);
    radiusX = 0.72;
    radiusZ = 1.32;
  } else if (kind === 'bus') {
    // Classic red Mumbai city bus (rounded roof, cream waist belt, recessed glass windows, route board!)
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.15, clearcoat: 0.65 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf2e4c9, roughness: 0.48 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 9.6),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.62, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.35, 8.6), redMat);
    body.position.y = 1.72;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const creamBelt = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 8.62), creamMat);
    creamBelt.position.y = 1.62;
    root.add(creamBelt);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.24, 8.4), creamMat);
    roof.position.y = 2.96;
    root.add(roof);

    // Side passenger window band
    for (let i = 0; i < 6; i++) {
      const wz = -3.1 + i * 1.24;
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.74), glassMat);
        win.position.set(side * 1.145, 2.22, wz);
        win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        root.add(win);
      }
    }

    // Front panoramic split windshield & destination sign board
    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.88), glassMat);
    fWin.position.set(0, 2.18, -4.32);
    fWin.rotation.y = Math.PI;
    root.add(fWin);

    const signTex = makeBusSignTexture('104 · दादर बाज़ार');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.32),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 2.75, -4.33);
    sign.rotation.y = Math.PI;
    root.add(sign);

    // Heavy chrome bumpers + twin headlamps + tail lamps
    for (const sz of [-4.36, 4.36]) {
      const bump = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.18, 0.16), darkMetalMat);
      bump.position.set(0, 0.62, sz);
      root.add(bump);
    }
    for (const sx of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.92, -4.32);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.06), tlMat);
      tl.position.set(sx, 0.95, 4.32);
      root.add(tl);
    }

    // 4 heavy bus wheels
    const wPos: [number, number][] = [
      [-1.12, -2.75],
      [1.12, -2.75],
      [-1.12, 2.65],
      [1.12, 2.65],
    ];
    for (const [wx, wz] of wPos) {
      const w = createAutoWheel(0.46, 0.28, 0xb8b2a6);
      w.position.set(wx, 0.46, wz);
      root.add(w);
      wheels.push(w);
    }
    radiusX = 1.2;
    radiusZ = 4.42;
  } else if (kind === 'truck') {
    // Decorated Indian cargo truck (marigold/ochre painted wooden bed, cab-over front, Hindi slogan!)
    const cabMat = new THREE.MeshPhysicalMaterial({ color: 0xea580c, roughness: 0.42, clearcoat: 0.55 });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
    const woodMat = new THREE.MeshStandardMaterial({
      map: textures.woodPlanks,
      color: 0xc28a38,
      roughness: 0.88,
    });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x2f5a4a, roughness: 0.94 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 6.8),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.6, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    // Front cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.88, 1.95), cabMat);
    cab.position.set(0, 1.56, -2.05);
    cab.castShadow = true;
    root.add(cab);

    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.34, 1.8), tealMat);
    cabTop.position.set(0, 2.66, -2.05);
    root.add(cabTop);

    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.72), glassMat);
    fWin.position.set(0, 1.98, -3.04);
    fWin.rotation.y = Math.PI;
    root.add(fWin);

    // Decorative chrome front grille
    for (let g = 0; g < 3; g++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.05), chromeMat);
      slat.position.set(0, 1.05 + g * 0.14, -3.04);
      root.add(slat);
    }

    // Wooden cargo bed + arched green tarpaulin cover
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.55, 4.15), woodMat);
    bed.position.set(0, 1.66, 1.05);
    bed.castShadow = true;
    bed.receiveShadow = true;
    root.add(bed);

    const tarp = new THREE.Mesh(
      new THREE.CylinderGeometry(1.09, 1.09, 4.12, 12, 1, false, 0, Math.PI),
      tarpMat
    );
    tarp.rotation.z = Math.PI / 2;
    tarp.rotation.x = Math.PI / 2;
    tarp.scale.set(1.0, 0.6, 1.0);
    tarp.position.set(0, 2.42, 1.05);
    root.add(tarp);

    // Painted Hindi slogan board on tailgate!
    const sloganTex = makeTruckBannerTexture('शुभ लाभ · सावधान');
    const tailgate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.96, 0.56),
      new THREE.MeshBasicMaterial({ map: sloganTex })
    );
    tailgate.position.set(0, 1.48, 3.14);
    root.add(tailgate);

    // Chassis & headlamps/taillights
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 5.8), darkMetalMat);
    chassis.position.set(0, 0.72, 0.1);
    root.add(chassis);
    for (const sx of [-0.76, 0.76]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.96, -3.05);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), tlMat);
      tl.position.set(sx, 0.88, 3.14);
      root.add(tl);
    }

    const wPos: [number, number][] = [
      [-1.02, -2.05],
      [1.02, -2.05],
      [-1.02, 1.85],
      [1.02, 1.85],
    ];
    for (const [wx, wz] of wPos) {
      const w = createAutoWheel(0.45, 0.28, 0xd4c398);
      w.position.set(wx, 0.45, wz);
      root.add(w);
      wheels.push(w);
    }
    radiusX = 1.15;
    radiusZ = 3.25;
  } else if (kind === 'taxi') {
    const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x161719, roughness: 0.32, metalness: 0.42, clearcoat: 0.78 });
    const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xf2b91b, roughness: 0.3, metalness: 0.15, clearcoat: 0.82 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.4),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.56, depthWrite: false })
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

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.53, 0.38, 1.86), glassMat);
    winBand.position.set(0, 1.11, 0.1);
    root.add(winBand);

    for (const sz of [-1.98, 1.98]) {
      const bump = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.11, 0.12), chromeMat);
      bump.position.set(0, 0.42, sz);
      root.add(bump);
    }
    for (const sx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.68, -1.94);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.05), tlMat);
      tl.position.set(sx, 0.68, 1.94);
      root.add(tl);
    }
    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.14, 0.19),
      new THREE.MeshStandardMaterial({ color: 0xfff3ab, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
    );
    taxiSign.position.set(0, 1.46, -0.1);
    root.add(taxiSign);

    const wOffsets: [number, number][] = [
      [-0.82, -1.24],
      [0.82, -1.24],
      [-0.82, 1.24],
      [0.82, 1.24],
    ];
    for (const [wx, wz] of wOffsets) {
      const w = createAutoWheel(0.32, 0.2, 0xdedad0);
      w.position.set(wx, 0.32, wz);
      root.add(w);
      wheels.push(w);
    }
    radiusX = 0.92;
    radiusZ = 2.02;
  } else if (kind === 'bike') {
    // Classic commuter motorcycle with teardrop fuel tank, chrome exhaust & rider
    const bikeColors = [0x991b1b, 0x1e3a8a, 0x1c1917, 0x14532d];
    const tankMat = new THREE.MeshPhysicalMaterial({
      color: bikeColors[seed % bikeColors.length],
      roughness: 0.28,
      metalness: 0.35,
      clearcoat: 0.85,
    });
    const wF = createAutoWheel(0.31, 0.1, 0xd4d0c8);
    wF.position.set(0, 0.31, -0.68);
    root.add(wF);
    const wR = createAutoWheel(0.31, 0.11, 0xd4d0c8);
    wR.position.set(0, 0.31, 0.64);
    root.add(wR);
    wheels.push(wF, wR);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.92), darkMetalMat);
    frame.position.set(0, 0.56, 0);
    root.add(frame);
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 6, 10), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.82, -0.2);
    root.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.66), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 }));
    seat.position.set(0, 0.74, 0.32);
    root.add(seat);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.88, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.18, 0.34, 0.34);
    root.add(exhaust);
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8), chromeMat);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 1.02, -0.45);
    root.add(hbar);

    const rider = createDetailedPerson(seed + 41);
    rider.root.position.set(0, 0.02, 0.18);
    rider.legL.rotation.x = 0.85;
    rider.legR.rotation.x = 0.85;
    rider.armL.rotation.x = 1.08;
    rider.armR.rotation.x = 1.08;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.2 })
    );
    helmet.position.set(0, 0.74, 0.0);
    rider.torso.add(helmet);
    root.add(rider.root);

    radiusX = 0.46;
    radiusZ = 0.9;
  } else {
    // Step-through scooter + helmeted rider
    const scooterPalette = [0x2a6a6f, 0x9c3d2a, 0x45608a, 0xd4c8b0, 0x5c422c];
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: scooterPalette[seed % scooterPalette.length],
      roughness: 0.32,
      metalness: 0.3,
      clearcoat: 0.72,
    });
    const wF = createAutoWheel(0.22, 0.1, 0xd8d2c6);
    wF.position.set(0, 0.22, -0.62);
    root.add(wF);
    const wR = createAutoWheel(0.22, 0.1, 0xd8d2c6);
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
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 8), chromeMat);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.98, -0.38);
    root.add(hbar);

    const rider = createDetailedPerson(seed + 17);
    rider.root.position.set(0, -0.02, 0.14);
    rider.legL.rotation.x = 0.9;
    rider.legR.rotation.x = 0.9;
    rider.armL.rotation.x = 1.05;
    rider.armR.rotation.x = 1.05;
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.24, metalness: 0.2 })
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
