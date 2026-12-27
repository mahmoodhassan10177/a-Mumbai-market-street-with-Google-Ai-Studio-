import * as THREE from 'three';
import type { TextureLibrary } from '../textures';

export function createRichMarketStall(textures: TextureLibrary, seed: number): THREE.Group {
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
    color: 0xa6835c,
    roughness: 0.92,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x35312d, roughness: 0.55, metalness: 0.68 });
  const burlapMat = new THREE.MeshStandardMaterial({ color: 0x9c7b52, roughness: 0.98 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a12b, roughness: 0.25, metalness: 0.88 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awnings[Math.floor(rng() * textures.awnings.length)],
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  // Soft stall ground shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.0),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.5, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Wooden pushcart (thela) bed + side crates
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 2.4), woodMat);
  deck.position.y = 0.86;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  for (const sx of [-0.7, 0.7]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 2.4), woodMat);
    rail.position.set(sx, 0.98, 0);
    group.add(rail);
  }
  for (const sz of [-1.16, 1.16]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.22, 0.08), woodMat);
    rail.position.set(0, 0.98, sz);
    group.add(rail);
    // Push handles extending past rear/front
    for (const sx of [-0.52, 0.52]) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), woodMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(sx, 0.88, sz + (sz > 0 ? 0.2 : -0.2));
      group.add(handle);
    }
  }

  // Spoked wheels with steel rims
  for (const sx of [-0.76, 0.76]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 7, 14), ironMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(sx, 0.4, 0);
    wheel.castShadow = true;
    group.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 8), woodMat);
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
  for (const sz of [-0.94, 0.94]) {
    for (const sx of [-0.56, 0.56]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), woodMat);
      leg.position.set(sx, 0.41, sz);
      group.add(leg);
    }
  }

  // Bamboo canopy poles + sloped striped tarpaulin awning
  for (const sz of [-1.06, 1.06]) {
    for (const sx of [-0.63, 0.63]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.032, sx < 0 ? 1.56 : 1.76, 6),
        woodMat
      );
      pole.position.set(sx, sx < 0 ? 1.73 : 1.83, sz);
      group.add(pole);
    }
  }
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.85), awningMat);
  awning.position.set(0, 2.6, 0);
  awning.rotation.x = -Math.PI / 2;
  awning.rotation.y = 0.14;
  awning.castShadow = true;
  group.add(awning);

  // Hanging marigold garland fringe along awning edge
  const fOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.8 });
  const fYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const gz = -1.0 + i * 0.4;
    for (let d = 0; d < 4; d++) {
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 6, 5),
        (i + d) % 2 === 0 ? fOrange : fYellow
      );
      flower.position.set(0.95, 2.38 - d * 0.11, gz);
      group.add(flower);
    }
  }

  // Warm hanging brass lantern illuminating the stall wares
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.18, 6),
    new THREE.MeshStandardMaterial({ color: 0xffe4a1, emissive: 0xffae42, emissiveIntensity: 1.5 })
  );
  lantern.position.set(0.15, 2.22, 0);
  group.add(lantern);

  // Stall specialty: fruit/veg OR spice sacks OR brassware!
  const stallType = seed % 3;
  if (stallType === 0) {
    // Overflowing fruit & veg pyramid mounds (mangoes, oranges, tomatoes, limes, greens)
    const palette = [0xf59e0b, 0xdc2626, 0xeab308, 0x3b8c2a, 0xf97316, 0x6b21a8];
    const geo = new THREE.SphereGeometry(0.1, 7, 6);
    for (let p = 0; p < 4; p++) {
      const mat = new THREE.MeshStandardMaterial({ color: palette[(seed + p) % palette.length], roughness: 0.68 });
      const baseZ = -0.8 + p * 0.54;
      for (let j = 0; j < 8; j++) {
        const layer = j >= 5 ? 1 : 0;
        const item = new THREE.Mesh(geo, mat);
        item.position.set(
          ((j % 3) - 1) * 0.24 + (rng() - 0.5) * 0.16,
          1.0 + layer * 0.14,
          baseZ + ((j % 2) - 0.5) * 0.18
        );
        item.scale.setScalar(0.85 + rng() * 0.35);
        group.add(item);
      }
    }
  } else if (stallType === 1) {
    // Burlap spice sacks overflowing with vibrant turmeric/chili/coriander cones!
    const spiceColors = [0xeab308, 0xb91c1c, 0xc2410c, 0x4d7c0f];
    for (let i = 0; i < 4; i++) {
      const sz = -0.78 + i * 0.52;
      const sx = (i % 2 === 0 ? -0.26 : 0.26);
      const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.36, 9), burlapMat);
      sack.position.set(sx, 1.09, sz);
      group.add(sack);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.26, 9),
        new THREE.MeshStandardMaterial({ color: spiceColors[i], roughness: 0.96 })
      );
      cone.position.set(sx, 1.38, sz);
      group.add(cone);
    }
  } else {
    // Gleaming hammered brass & copper pots/urns
    for (let i = 0; i < 5; i++) {
      const mat = i % 2 === 0 ? brassMat : new THREE.MeshStandardMaterial({ color: 0xb8643c, roughness: 0.28, metalness: 0.85 });
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat);
      pot.scale.set(1, 0.85, 1);
      pot.position.set((i % 2 === 0 ? -0.26 : 0.26), 1.08, -0.78 + i * 0.39);
      group.add(pot);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 10), mat);
      neck.position.set(pot.position.x, 1.25, pot.position.z);
      group.add(neck);
    }
  }

  // Stacked wooden crate resting on ground beside pushcart
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.52), woodMat);
  crate.position.set(-0.22, 0.21, 1.48);
  crate.castShadow = true;
  group.add(crate);

  return group;
}

export function createParkedBicycle(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.92 });
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x6b5134, roughness: 0.88 });

  for (const wz of [-0.52, 0.52]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 16), tyreMat);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.33, wz);
    g.add(w);
  }
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), frameMat);
  topTube.rotation.x = Math.PI / 2;
  topTube.position.set(0, 0.74, 0.0);
  g.add(topTube);
  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), frameMat);
  seatPost.position.set(0, 0.6, 0.26);
  g.add(seatPost);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.22), tyreMat);
  seat.position.set(0, 0.89, 0.26);
  g.add(seat);
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 6), frameMat);
  hbar.rotation.z = Math.PI / 2;
  hbar.position.set(0, 0.92, -0.44);
  g.add(hbar);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.24), basketMat);
  basket.position.set(0, 0.78, -0.54);
  g.add(basket);
  return g;
}
