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
  headlightBeam: THREE.Group;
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
  const headlightBeam = new THREE.Group();
  headlightBeam.visible = false;
  root.add(headlightBeam);

  const addBeamAt = (x: number, y: number, z: number, wide = 1.8) => {
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(wide * 0.22, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe096,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(x, y, z - 0.08);
    halo.rotation.y = Math.PI;
    headlightBeam.add(halo);

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(wide * 1.15, 12),
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(1.0, 2.2, 1.0);
    pool.position.set(x, 0.025, z - 3.6);
    headlightBeam.add(pool);
  };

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
    addBeamAt(0, 0.72, -1.36, 1.35);
  } else if (kind === 'bus') {
    // Classic deep-crimson Mumbai city bus (rounded roof edge, split windshield, wipers, grille, mirrors!)
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0x6b1010, roughness: 0.36, metalness: 0.18, clearcoat: 0.62 });
    const darkRedMat = new THREE.MeshStandardMaterial({ color: 0x450b0b, roughness: 0.56 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xd9c6a6, roughness: 0.62 });
    const rubberTrim = new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.9 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 9.6),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.64, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.34, 8.6), redMat);
    body.position.y = 1.72;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Lower darker weathered skirt band
    const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.48, 8.62), darkRedMat);
    lowerSkirt.position.y = 0.78;
    root.add(lowerSkirt);

    const creamBelt = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.26, 8.64), creamMat);
    creamBelt.position.y = 1.56;
    root.add(creamBelt);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 8.44), creamMat);
    roof.position.y = 2.97;
    root.add(roof);
    const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.07, 8.4, 12, 1, false, 0, Math.PI), creamMat);
    roofCap.rotation.z = Math.PI / 2;
    roofCap.rotation.x = Math.PI / 2;
    roofCap.scale.set(1, 0.16, 1);
    roofCap.position.y = 3.09;
    root.add(roofCap);
    for (const mx of [-0.9, 0.9]) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.07, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 })
      );
      marker.position.set(mx, 3.06, -4.23);
      root.add(marker);
    }

    // Side passenger windows with black rubber gaskets & vertical mullions
    for (let i = 0; i < 6; i++) {
      const wz = -3.1 + i * 1.24;
      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.8), rubberTrim);
        frame.position.set(side * 1.138, 2.22, wz);
        frame.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        root.add(frame);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.7), glassMat);
        win.position.set(side * 1.145, 2.22, wz);
        win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        root.add(win);
      }
    }

    // Front panoramic split windshield with rubber frame, center mullion & twin wipers
    const wsFrame = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 0.96), rubberTrim);
    wsFrame.position.set(0, 2.18, -4.31);
    wsFrame.rotation.y = Math.PI;
    root.add(wsFrame);
    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.84), glassMat);
    fWin.position.set(0, 2.18, -4.32);
    fWin.rotation.y = Math.PI;
    root.add(fWin);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.04), rubberTrim);
    mullion.position.set(0, 2.18, -4.33);
    root.add(mullion);
    for (const wx of [-0.52, 0.44]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.03), rubberTrim);
      wiper.position.set(wx, 1.98, -4.34);
      wiper.rotation.z = -0.35;
      root.add(wiper);
    }

    // Side wing mirrors extending on steel brackets
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), darkMetalMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(side * 1.24, 2.28, -4.15);
      root.add(arm);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.14), rubberTrim);
      mir.position.set(side * 1.38, 2.22, -4.15);
      root.add(mir);
    }

    // Steel radiator grille slats on front nose
    const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.42, 0.04), rubberTrim);
    grilleBack.position.set(0, 1.02, -4.31);
    root.add(grilleBack);
    for (let g = 0; g < 4; g++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.042, 0.05), chromeMat);
      slat.position.set(0, 0.87 + g * 0.1, -4.325);
      root.add(slat);
    }

    const signTex = makeBusSignTexture('104 · दादर बाज़ार');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.68, 0.32),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 2.75, -4.33);
    sign.rotation.y = Math.PI;
    root.add(sign);

    // Heavy bumpers, chrome headlight bezels, amber indicators & tail lamps
    for (const sz of [-4.36, 4.36]) {
      const bump = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.18, 0.16), darkMetalMat);
      bump.position.set(0, 0.62, sz);
      root.add(bump);
    }
    const indMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 });
    for (const sx of [-0.82, 0.82]) {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.06, 14), chromeMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(sx, 0.96, -4.315);
      root.add(bezel);
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.96, -4.32);
      root.add(hl);
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.05), indMat);
      ind.position.set(sx * 1.06, 1.24, -4.32);
      root.add(ind);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.06), tlMat);
      tl.position.set(sx, 0.95, 4.32);
      root.add(tl);
    }

    // 4 heavy bus wheels + dark arch rims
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
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 0.12, 14, 1, false, 0, Math.PI),
        rubberTrim
      );
      arch.rotation.z = Math.PI / 2;
      arch.position.set(wx * 0.99, 0.48, wz);
      root.add(arch);
    }
    radiusX = 1.2;
    radiusZ = 4.42;
    addBeamAt(-0.82, 0.96, -4.34, 1.85);
    addBeamAt(0.82, 0.96, -4.34, 1.85);
  } else if (kind === 'truck') {
    // Decorated Indian cargo truck (marigold/ochre painted wooden slatted bed, cab-over front, ropes & mirrors!)
    const cabMat = new THREE.MeshPhysicalMaterial({ color: 0xc2410c, roughness: 0.4, clearcoat: 0.58 });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f5c54, roughness: 0.72 });
    const woodMat = new THREE.MeshStandardMaterial({
      map: textures.woodPlanks,
      color: 0xb87f2f,
      roughness: 0.88,
    });
    const ribWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a4b1e, roughness: 0.9 });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x264c3e, roughness: 0.94 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xcab082, roughness: 0.92 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 6.8),
      new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.62, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    // Front cab + wing mirrors + split windshield
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.88, 1.95), cabMat);
    cab.position.set(0, 1.56, -2.05);
    cab.castShadow = true;
    root.add(cab);

    const cabTop = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.34, 1.84), tealMat);
    cabTop.position.set(0, 2.66, -2.05);
    root.add(cabTop);

    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.72), glassMat);
    fWin.position.set(0, 1.98, -3.04);
    fWin.rotation.y = Math.PI;
    root.add(fWin);
    const tMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.04), darkMetalMat);
    tMullion.position.set(0, 1.98, -3.045);
    root.add(tMullion);

    for (const side of [-1, 1]) {
      const mArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6), darkMetalMat);
      mArm.rotation.z = Math.PI / 2;
      mArm.position.set(side * 1.14, 2.02, -2.85);
      root.add(mArm);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.12), darkMetalMat);
      mir.position.set(side * 1.26, 1.96, -2.85);
      root.add(mir);
    }

    // Decorative chrome front grille & orange bumper bar
    for (let g = 0; g < 3; g++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.05), chromeMat);
      slat.position.set(0, 1.05 + g * 0.14, -3.04);
      root.add(slat);
    }
    const frontBump = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 0.18), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));
    frontBump.position.set(0, 0.62, -3.06);
    root.add(frontBump);

    // Wooden cargo bed with external horizontal slat ribs & corner rope straps
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.55, 4.15), woodMat);
    bed.position.set(0, 1.66, 1.05);
    bed.castShadow = true;
    bed.receiveShadow = true;
    root.add(bed);

    for (const side of [-1, 1]) {
      for (const ry of [1.1, 1.65, 2.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 4.18), ribWoodMat);
        rail.position.set(side * 1.1, ry, 1.05);
        root.add(rail);
      }
      for (const rz of [-0.95, 0.4, 1.7, 3.0]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.6, 0.08), ribWoodMat);
        post.position.set(side * 1.1, 1.66, rz);
        root.add(post);
      }
    }

    const tarp = new THREE.Mesh(
      new THREE.CylinderGeometry(1.09, 1.09, 4.12, 12, 1, false, 0, Math.PI),
      tarpMat
    );
    tarp.rotation.z = Math.PI / 2;
    tarp.rotation.x = Math.PI / 2;
    tarp.scale.set(1.0, 0.6, 1.0);
    tarp.position.set(0, 2.42, 1.05);
    root.add(tarp);

    for (const rz of [-0.35, 1.05, 2.45]) {
      const ropeArch = new THREE.Mesh(
        new THREE.TorusGeometry(1.11, 0.02, 6, 14, Math.PI),
        ropeMat
      );
      ropeArch.position.set(0, 2.42, rz);
      ropeArch.scale.set(1, 0.62, 1);
      root.add(ropeArch);
    }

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
    addBeamAt(-0.76, 0.96, -3.08, 1.8);
    addBeamAt(0.76, 0.96, -3.08, 1.8);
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
    addBeamAt(-0.58, 0.68, -1.98, 1.45);
    addBeamAt(0.58, 0.68, -1.98, 1.45);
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
    addBeamAt(0, 0.86, -0.58, 1.1);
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
    addBeamAt(0, 0.78, -0.52, 1.0);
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
    headlightBeam,
  };
}
