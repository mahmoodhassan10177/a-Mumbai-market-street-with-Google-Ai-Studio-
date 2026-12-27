import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export interface BuildingOptions {
  width: number;
  depth: number;
  floors: number;
  shopIdx: number;
  side: -1 | 1; // -1 left (-X), +1 right (+X)
  seed: number;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createBuildingFacade(
  textures: TextureLibrary,
  opts: BuildingOptions
): THREE.Group {
  const rng = seededRandom(opts.seed);
  const group = new THREE.Group();

  const wallPalette = [
    0xd8a878, // warm Mumbai sandstone ochre
    0xc27756, // sun-baked terracotta
    0xd8c6a2, // weathered lime cream
    0x5e8b84, // heritage seafoam teal
    0xc4827a, // dusty salmon rose
    0x8b9dad, // colonial slate-blue
    0xd1ad54, // faded turmeric yellow
    0xb59c84, // raw cement stucco
  ];
  const wallColor = wallPalette[Math.floor(rng() * wallPalette.length)];
  const floorH = 3.35;
  const totalH = opts.floors * floorH;
  const facing = -opts.side; // toward street center x = 0

  const plasterTex = rng() > 0.4 ? textures.plasterBroken : textures.plasterPainted;
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: wallColor,
    roughness: 0.92,
    metalness: 0.02,
  });
  const grimeMat = new THREE.MeshStandardMaterial({
    color: 0x3b3129,
    roughness: 0.96,
    metalness: 0.01,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe3d4bc,
    roughness: 0.86,
  });
  const shutterWoodMat = new THREE.MeshStandardMaterial({
    color: rng() > 0.5 ? 0x264c43 : rng() > 0.5 ? 0x563522 : 0x3d4d63,
    roughness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x232221,
    roughness: 0.54,
    metalness: 0.74,
  });
  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0x4b4742,
    roughness: 0.68,
    metalness: 0.35,
  });

  // Main solid building volume (street-facing plane sits at local x = 0)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(opts.depth, totalH, opts.width),
    wallMat
  );
  body.position.set(opts.side * opts.depth * 0.5, totalH * 0.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle weathered dark stone plinth / damp ground-level grime band (grounds building cleanly!)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.72, opts.width + 0.04),
    grimeMat
  );
  plinth.position.set(facing * 0.04, 0.36, 0);
  group.add(plinth);

  // Corner molded pilasters for architectural relief & crisp vertical shadows
  for (const pz of [-opts.width * 0.48, opts.width * 0.48]) {
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, totalH, 0.42),
      trimMat
    );
    pilaster.position.set(facing * 0.08, totalH * 0.5, pz);
    pilaster.receiveShadow = true;
    group.add(pilaster);
  }

  // Vertical exterior rainwater drainpipe down one side corner
  const pipeZ = (rng() > 0.5 ? 1 : -1) * (opts.width * 0.42);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, totalH + 0.2, 8), pipeMat);
  pipe.position.set(facing * 0.2, totalH * 0.5, pipeZ);
  group.add(pipe);

  // Molded rooftop parapet & stepped colonial cornice
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.34, opts.width + 0.22),
    trimMat
  );
  cornice.position.set(facing * 0.18, totalH - 0.08, 0);
  group.add(cornice);
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(opts.depth + 0.32, 0.78, opts.width + 0.08),
    wallMat
  );
  parapet.position.set(opts.side * opts.depth * 0.5 + facing * 0.1, totalH + 0.42, 0);
  group.add(parapet);

  // Rooftop ribbed black plastic water tank (classic Mumbai skyline detail!)
  if (rng() > 0.42) {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.74, 1.38, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e1f21, roughness: 0.58 })
    );
    tank.position.set(opts.side * 2.4, totalH + 1.4, (rng() - 0.5) * opts.width * 0.4);
    group.add(tank);
    const tankCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x2b2c2e, roughness: 0.55 })
    );
    tankCap.position.set(tank.position.x, totalH + 2.15, tank.position.z);
    group.add(tankCap);
  }

  // Ground-floor recessed shop arcade opening
  const shopOpenW = opts.width * 0.78;
  const shopOpenH = 2.68;
  const isWarmOpen = rng() > 0.2;
  if (isWarmOpen) {
    const bayBack = new THREE.Mesh(
      new THREE.PlaneGeometry(shopOpenW, shopOpenH),
      new THREE.MeshStandardMaterial({
        color: 0x2a1c12,
        emissive: 0xffa84d,
        emissiveIntensity: 0.48,
        roughness: 0.9,
      })
    );
    bayBack.position.set(facing * 0.05, shopOpenH * 0.5 + 0.16, 0);
    bayBack.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(bayBack);

    // Subtle interior counter shelf & warm hanging tungsten bulb
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.85, shopOpenW * 0.88),
      new THREE.MeshStandardMaterial({ map: textures.woodPlanks, color: 0x7c5c3e, roughness: 0.86 })
    );
    counter.position.set(facing * 0.26, 0.58, 0);
    group.add(counter);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff0b8 })
    );
    bulb.position.set(facing * 0.45, 2.52, 0);
    group.add(bulb);

    // Half-rolled corrugated shutter hood at top
    const rolledHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, shopOpenW + 0.1, 10),
      new THREE.MeshStandardMaterial({ map: textures.shutter, roughness: 0.58, metalness: 0.6 })
    );
    rolledHood.rotation.x = Math.PI / 2;
    rolledHood.position.set(facing * 0.16, shopOpenH + 0.16, 0);
    group.add(rolledHood);
  } else {
    const shutter = new THREE.Mesh(
      new THREE.PlaneGeometry(shopOpenW, shopOpenH),
      new THREE.MeshStandardMaterial({
        map: textures.shutter,
        roughness: 0.62,
        metalness: 0.55,
      })
    );
    shutter.position.set(facing * 0.06, shopOpenH * 0.5 + 0.16, 0);
    shutter.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(shutter);
  }

  // Painted Hindi Devanagari signboard on iron brackets
  const boardTex = textures.shopBoards[opts.shopIdx % textures.shopBoards.length];
  const boardW = Math.min(opts.width * 0.86, 6.4);
  const boardH = boardW * 0.25;
  const boardY = 3.72;
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, boardH + 0.14, boardW + 0.14),
    ironMat
  );
  boardFrame.position.set(facing * 0.24, boardY, 0);
  boardFrame.castShadow = true;
  group.add(boardFrame);

  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  boardFace.position.set(facing * 0.315, boardY, 0);
  boardFace.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  group.add(boardFace);

  // Cantilevered shop awning (striped canvas OR weathered corrugated tin) with diagonal iron struts!
  const awningW = opts.width * 0.92;
  const awningDepth = 2.15 + rng() * 0.45;
  const awningMat =
    rng() > 0.4
      ? new THREE.MeshStandardMaterial({
          map: textures.awnings[Math.floor(rng() * textures.awnings.length)],
          roughness: 0.9,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          map: textures.corrugated,
          roughness: 0.6,
          metalness: 0.55,
          side: THREE.DoubleSide,
        });
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(awningDepth, awningW), awningMat);
  awning.position.set(facing * (awningDepth * 0.49), 2.74, 0);
  awning.rotation.x = -Math.PI / 2;
  awning.rotation.y = facing * 0.24;
  awning.castShadow = true;
  awning.receiveShadow = true;
  group.add(awning);

  for (const sz of [-awningW * 0.42, awningW * 0.42]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6), ironMat);
    strut.position.set(facing * (awningDepth * 0.4), 2.28, sz);
    strut.rotation.z = facing * 1.1;
    group.add(strut);
  }

  // Hanging perpendicular mini bazaar blade sign for authentic street rhythm
  if (rng() > 0.55) {
    const bladeZ = (rng() > 0.5 ? 1 : -1) * (opts.width * 0.34);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.58, 0.06),
      new THREE.MeshStandardMaterial({
        color: rng() > 0.5 ? 0xd97706 : 0x1c4f44,
        roughness: 0.65,
      })
    );
    blade.position.set(facing * 0.72, 4.7, bladeZ);
    group.add(blade);
    const bRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 5), ironMat);
    bRod.rotation.z = Math.PI / 2;
    bRod.position.set(facing * 0.35, 4.98, bladeZ);
    group.add(bRod);
  }

  // Upper floors: corbeled balconies, wrought-iron rails, louvered teak shutters, AC units & laundry
  for (let f = 1; f < opts.floors; f++) {
    const fy = f * floorH + 0.16;

    // Floor belt molding
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, opts.width + 0.12), trimMat);
    belt.position.set(facing * 0.12, fy, 0);
    group.add(belt);

    if (rng() > 0.14) {
      const balW = opts.width * (0.64 + rng() * 0.24);
      const balD = 1.25;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(balD, 0.17, balW), trimMat);
      slab.position.set(facing * (balD * 0.5), fy + 0.085, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);

      // Molded stone corbel support brackets underneath balcony slab
      for (let c = -1; c <= 1; c++) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(balD * 0.78, 0.28, 0.22), trimMat);
        corbel.position.set(facing * (balD * 0.4), fy - 0.14, c * (balW * 0.34));
        group.add(corbel);
      }

      // Wrought-iron balcony railing (double horizontal rail + dense balusters)
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, balW), ironMat);
      railTop.position.set(facing * (balD - 0.06), fy + 1.06, 0);
      group.add(railTop);
      const railMid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, balW), ironMat);
      railMid.position.set(facing * (balD - 0.06), fy + 0.28, 0);
      group.add(railMid);

      const balCount = Math.max(5, Math.floor(balW / 0.48));
      for (let b = 0; b <= balCount; b++) {
        const bz = -balW * 0.5 + (b / balCount) * balW;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.98, 0.032), ironMat);
        post.position.set(facing * (balD - 0.06), fy + 0.58, bz);
        group.add(post);
      }
      for (const endZ of [-balW * 0.5, balW * 0.5]) {
        const ret = new THREE.Mesh(new THREE.BoxGeometry(balD, 0.06, 0.06), ironMat);
        ret.position.set(facing * (balD * 0.5), fy + 1.06, endZ);
        group.add(ret);
      }

      // Potted terracotta plants on balcony ledge
      if (rng() > 0.45) {
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.1, 0.24, 8),
          new THREE.MeshStandardMaterial({ color: 0xa64b2a, roughness: 0.88 })
        );
        pot.position.set(facing * (balD - 0.28), fy + 0.28, -balW * 0.34);
        group.add(pot);
        const plant = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 7, 6),
          new THREE.MeshStandardMaterial({ color: 0x2f6324, roughness: 0.88 })
        );
        plant.position.set(facing * (balD - 0.28), fy + 0.48, -balW * 0.34);
        group.add(plant);
      }

      // Drying cotton laundry draped naturally over balcony rail
      if (rng() > 0.54) {
        const clothPalette = [0xe8d9c4, 0xc45642, 0x3b6c80, 0xd4a442, 0x7c3f63];
        for (let cl = 0; cl < 2; cl++) {
          const cloth = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, 0.58 + rng() * 0.28, 0.72),
            new THREE.MeshStandardMaterial({
              color: clothPalette[Math.floor(rng() * clothPalette.length)],
              roughness: 0.96,
            })
          );
          cloth.position.set(facing * (balD + 0.03), fy + 0.72, -balW * 0.18 + cl * 1.1);
          group.add(cloth);
        }
      }
    }

    // Outdoor weathered AC condenser box (adds instant authentic Mumbai realism!)
    if (rng() > 0.52) {
      const ac = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.56, 0.78),
        new THREE.MeshStandardMaterial({ color: 0xd0cbc0, roughness: 0.65 })
      );
      ac.position.set(facing * 0.24, fy + 2.25, opts.width * 0.33 * (rng() > 0.5 ? 1 : -1));
      group.add(ac);
      const fanGrille = new THREE.Mesh(
        new THREE.CircleGeometry(0.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x2a2927, roughness: 0.7 })
      );
      fanGrille.position.set(facing * 0.46, ac.position.y, ac.position.z - 0.12);
      fanGrille.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(fanGrille);
    }

    // Arched/louvered teak windows with subtle warm interior evening glow
    const winCount = opts.width > 7.4 ? 2 : 1;
    for (let w = 0; w < winCount; w++) {
      const wz = winCount === 1 ? 0 : (w === 0 ? -opts.width * 0.24 : opts.width * 0.24);
      const lit = rng() > 0.48;
      const winPane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 1.72),
        new THREE.MeshStandardMaterial({
          color: 0x231d17,
          emissive: lit ? 0xf5ad58 : 0x000000,
          emissiveIntensity: lit ? 0.3 : 0,
          roughness: 0.6,
        })
      );
      winPane.position.set(facing * 0.055, fy + 1.4, wz);
      winPane.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(winPane);

      // Window sill & arched header
      const winHeader = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 1.48), trimMat);
      winHeader.position.set(facing * 0.1, fy + 2.32, wz);
      group.add(winHeader);

      for (const sSide of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.74, 0.44), shutterWoodMat);
        sh.position.set(facing * 0.14, fy + 1.4, wz + sSide * 0.8);
        sh.rotation.y = sSide * (0.3 + rng() * 0.28);
        group.add(sh);
      }
    }
  }

  return group;
}
