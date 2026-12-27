import * as THREE from 'three';

export interface RainSystem {
  group: THREE.Group;
  wetReflectionPlane: THREE.Mesh;
  wsDropsMesh: THREE.Mesh;
  setVisible: (visible: boolean) => void;
  update: (
    dt: number,
    simTime: number,
    playerX: number,
    playerZ: number,
    playerHeading: number,
    playerSpeed: number,
    wiperAngle: number
  ) => void;
  attachToWindscreen: (wsDropsTarget: THREE.Mesh) => void;
  dispose: () => void;
}

interface DropSeed {
  x: number;
  y: number;
  z: number;
  len: number;
  speed: number;
}

interface RingSeed {
  x: number;
  z: number;
  age: number;
  duration: number;
  maxScale: number;
}

interface GlassDrop {
  x: number;
  y: number;
  r: number;
  vy: number;
  angleFromPivot: number;
  distFromPivot: number;
  cleared: boolean;
  regrow: number;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Dedicated RAIN system (8:30 PM Mumbai post-downpour):
 * - Thin translucent falling rain streaks around the camera corridor
 * - Soft lamp-lit rain glow curtains under streetlamps so drops visibly catch warm light
 * - Tiny expanding concentric ripple rings on the wet road (custom shader, NEVER white dots)
 * - Fast shader-driven wet black road reflections of lit shops, lamps & headlights
 * - Live windscreen clinging rain drops wiped cleanly by the animated wiper arc
 */
export function createRainSystem(roadHalfWidth: number, streetLen: number): RainSystem {
  const rng = seededRandom(8302026);
  const group = new THREE.Group();
  group.visible = false;

  // 1. Thin falling rain streaks (LineSegments — razor-thin, fast, zero white dots!)
  const streakCount = 900;
  const drops: DropSeed[] = [];
  const streakPos = new Float32Array(streakCount * 2 * 3);
  const streakCol = new Float32Array(streakCount * 2 * 3);
  for (let i = 0; i < streakCount; i++) {
    const x = (rng() - 0.5) * 24;
    const y = rng() * 14;
    const z = (rng() - 0.5) * 38;
    const len = 0.36 + rng() * 0.42;
    const speed = 11.8 + rng() * 5.0;
    drops.push({ x, y, z, len, speed });

    const b = 0.68 + rng() * 0.32;
    const cIdx = i * 6;
    streakCol[cIdx] = 0.44 * b;
    streakCol[cIdx + 1] = 0.54 * b;
    streakCol[cIdx + 2] = 0.72 * b;
    streakCol[cIdx + 3] = 0.86 * b;
    streakCol[cIdx + 4] = 0.92 * b;
    streakCol[cIdx + 5] = 1.0 * b;
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  streakGeo.setAttribute('color', new THREE.BufferAttribute(streakCol, 3));
  const streakMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const streakLines = new THREE.LineSegments(streakGeo, streakMat);
  streakLines.frustumCulled = false;
  streakLines.renderOrder = 4;
  group.add(streakLines);

  // 2. Pooled FrontSide warm lamp-lit rain glow cones snapped to the nearest 5 pole pairs ahead of player (massive FPS win!)
  const lampCurtainCanvas = document.createElement('canvas');
  lampCurtainCanvas.width = 128;
  lampCurtainCanvas.height = 256;
  const lCtx = lampCurtainCanvas.getContext('2d')!;
  const coneGrad = lCtx.createRadialGradient(64, 10, 2, 64, 88, 108);
  coneGrad.addColorStop(0, 'rgba(255, 198, 104, 0.34)');
  coneGrad.addColorStop(0.24, 'rgba(255, 168, 72, 0.14)');
  coneGrad.addColorStop(0.6, 'rgba(255, 145, 50, 0.03)');
  coneGrad.addColorStop(1, 'rgba(255, 138, 38, 0)');
  lCtx.fillStyle = coneGrad;
  lCtx.fillRect(0, 0, 128, 256);
  lCtx.strokeStyle = 'rgba(255, 224, 162, 0.42)';
  lCtx.lineWidth = 0.8;
  for (let s = 0; s < 42; s++) {
    const sx = 22 + rng() * 84;
    const sy = 10 + rng() * 185;
    const sl = 15 + rng() * 28;
    const fade = Math.max(0, 1 - sy / 205) * (1 - Math.abs(sx - 64) / 46);
    lCtx.globalAlpha = fade * 0.68;
    lCtx.beginPath();
    lCtx.moveTo(sx, sy);
    lCtx.lineTo(sx - 1.5, sy + sl);
    lCtx.stroke();
  }
  lCtx.globalAlpha = 1;
  const lampCurtainTex = new THREE.CanvasTexture(lampCurtainCanvas);
  lampCurtainTex.colorSpace = THREE.SRGBColorSpace;
  const lampCurtainMat = new THREE.MeshBasicMaterial({
    map: lampCurtainTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const curtainGeo = new THREE.PlaneGeometry(2.1, 4.2);
  const lampCurtainPool: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(curtainGeo, lampCurtainMat);
    group.add(c);
    lampCurtainPool.push(c);
  }

  // 3. Tiny delicate expanding ripple rings on the wet road (never thick hoops, never white dots!)
  const ringCount = 135;
  const rings: RingSeed[] = [];
  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 16);
  ringGeo.rotateX(-Math.PI / 2);
  const ringLifeArr = new Float32Array(ringCount);
  const ringLifeAttr = new THREE.InstancedBufferAttribute(ringLifeArr, 1);
  ringGeo.setAttribute('aLife', ringLifeAttr);

  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    uniforms: {
      uColor: { value: new THREE.Color(0xc8dcf0) },
    },
    vertexShader: `
      attribute float aLife;
      varying float vLife;
      void main() {
        vLife = aLife;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vLife;
      void main() {
        float alpha = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.32, 1.0, vLife)) * 0.36;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const ringInst = new THREE.InstancedMesh(ringGeo, ringMat, ringCount);
  ringInst.frustumCulled = false;
  ringInst.renderOrder = 3;
  for (let i = 0; i < ringCount; i++) {
    rings.push({
      x: (rng() - 0.5) * (roadHalfWidth * 1.88),
      z: (rng() - 0.5) * 28,
      age: rng() * 0.62,
      duration: 0.48 + rng() * 0.34,
      maxScale: 0.085 + rng() * 0.055,
    });
  }
  group.add(ringInst);

  // 4. Fast shader-driven wet black road reflections (broken realistic shopfront mirrors, lamps & headlights!)
  const wetTotalLen = streetLen + 110;
  const wetGeo = new THREE.PlaneGeometry(roadHalfWidth * 2 + 0.2, wetTotalLen, 1, 1);
  wetGeo.rotateX(-Math.PI / 2);
  const wetMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector2(0, 0) },
      uPlayerHeading: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uPlayerPos;
      uniform float uPlayerHeading;
      varying vec3 vWorldPos;

      float hash1(float n) {
        return fract(sin(n) * 43758.5453);
      }

      void main() {
        float x = vWorldPos.x;
        float z = vWorldPos.z;

        // Organic non-repeating wet ripple shimmer (no washboard horizontal stripes!)
        float r1 = sin(z * 2.9 + x * 2.4 + uTime * 2.4);
        float r2 = sin(z * 5.3 - x * 6.1 - uTime * 3.1);
        float rip = 0.86 + 0.14 * (r1 * r2);
        float damp = 0.48 + 0.52 * smoothstep(-0.3, 0.7, sin(z * 0.23 + x * 0.55) * cos(z * 0.11 - x * 0.35));

        // Glossy wet-black asphalt darkening base
        vec3 col = vec3(0.01, 0.013, 0.02);
        float alpha = 0.72 + 0.1 * damp;

        // Subtle broken mirrored shopfront reflections (distinct colored bays + dark gaps between shops!)
        float bay = floor((z + 400.0) / 10.2);
        float bLoc = abs(fract((z + 400.0) / 10.2) - 0.5) * 2.0; // 0 center, 1 edge
        float gapMask = smoothstep(0.92, 0.35, bLoc);
        float litL = step(0.32, hash1(bay * 1.7 + 3.1)) * gapMask;
        float litR = step(0.32, hash1(bay * 2.3 + 9.7)) * gapMask;

        float distL = max(0.0, x + 5.25);
        float distR = max(0.0, 5.25 - x);
        float fallL = max(0.0, 1.0 - distL * 0.26);
        float fallR = max(0.0, 1.0 - distR * 0.26);
        fallL = fallL * fallL * litL;
        fallR = fallR * fallR * litR;

        // Rich shop color palette matching warm amber, terracotta, teal & cool fluorescent signs
        float hL = hash1(bay * 5.1);
        vec3 sColL = hL > 0.7 ? vec3(0.95, 0.46, 0.18)
                   : hL > 0.4 ? vec3(0.96, 0.72, 0.32)
                   : hL > 0.18 ? vec3(0.36, 0.78, 0.72)
                   : vec3(0.88, 0.36, 0.32);
        float hR = hash1(bay * 7.9 + 1.4);
        vec3 sColR = hR > 0.7 ? vec3(0.92, 0.48, 0.2)
                   : hR > 0.4 ? vec3(0.96, 0.7, 0.3)
                   : hR > 0.18 ? vec3(0.42, 0.72, 0.92)
                   : vec3(0.86, 0.4, 0.28);

        col += (sColL * fallL + sColR * fallR) * (0.28 + 0.32 * damp) * rip * 0.72;

        // Focused amber streetlamp mirror pillars every 28m
        float lLoc = abs(fract((z - 8.0) / 28.0) - 0.5);
        if (lLoc > 0.0) lLoc = 0.5 - lLoc; // distance to nearest pole
        float lZ = max(0.0, 1.0 - lLoc * 6.5);
        lZ *= lZ;
        float lxL = max(0.0, 1.0 - abs(x + 4.35) * 0.62);
        float lxR = max(0.0, 1.0 - abs(x - 4.35) * 0.62);
        col += vec3(1.0, 0.66, 0.24) * (lxL * lxL + lxR * lxR) * lZ * rip * 0.52;

        // Crisp player headlight forward reflection cone on wet black asphalt
        vec2 rel = vec2(x - uPlayerPos.x, z - uPlayerPos.y);
        float s = sin(uPlayerHeading);
        float c = cos(uPlayerHeading);
        float fwd = -(rel.x * -s + rel.y * c);
        float lat = abs(rel.x * c + rel.y * s);
        if (fwd > 0.4 && fwd < 24.0) {
          float spread = 0.55 + fwd * 0.12;
          float latF = max(0.0, 1.0 - lat / spread);
          float fwdF = max(0.0, 1.0 - fwd * 0.042);
          col += vec3(1.0, 0.88, 0.62) * latF * latF * fwdF * rip * 0.58;
        }

        // Cool subtle midnight sky sheen along damp road crown
        float crown = max(0.0, 1.0 - abs(x) * 0.22);
        col += vec3(0.16, 0.26, 0.46) * crown * crown * damp * 0.085;

        alpha = clamp(alpha + (fallL + fallR) * 0.12, 0.0, 0.9);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const wetReflectionPlane = new THREE.Mesh(wetGeo, wetMat);
  wetReflectionPlane.position.set(0, 0.016, -streetLen * 0.5 + 8);
  wetReflectionPlane.renderOrder = 2;
  group.add(wetReflectionPlane);

  // 5. Windscreen clinging raindrops canvas texture (cleared cleanly along the live wiper arc!)
  const wsCanvas = document.createElement('canvas');
  wsCanvas.width = 512;
  wsCanvas.height = 256;
  const wsCtx = wsCanvas.getContext('2d')!;
  const wsDropsTex = new THREE.CanvasTexture(wsCanvas);
  wsDropsTex.colorSpace = THREE.SRGBColorSpace;
  const wsDropsMat = new THREE.MeshBasicMaterial({
    map: wsDropsTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  let wsDropsMesh: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.58), wsDropsMat);

  // Seed clinging crisp refractive water droplets strictly INSIDE the glass frame (24..488)
  const glassDrops: GlassDrop[] = [];
  for (let i = 0; i < 310; i++) {
    const x = 28 + rng() * 456;
    const y = 14 + rng() * 228;
    const dx = x - 256;
    const dy = 250 - y;
    glassDrops.push({
      x,
      y,
      r: 1.0 + rng() * 2.1,
      vy: 5 + rng() * 16,
      angleFromPivot: Math.atan2(dx, Math.max(1, dy)),
      distFromPivot: Math.hypot(dx, dy),
      cleared: false,
      regrow: rng() * 2.0,
    });
  }

  let prevWiperAngle = 0;
  let wsRedrawTimer = 0;
  const dummy = new THREE.Object3D();

  const drawWindscreen = () => {
    wsCtx.clearRect(0, 0, 512, 256);

    // Subtle cool mist/condensation film outside the wiped wiper arc so the clean swept fan reads instantly!
    wsCtx.save();
    wsCtx.fillStyle = 'rgba(175, 204, 232, 0.14)';
    wsCtx.fillRect(0, 0, 512, 256);
    wsCtx.globalCompositeOperation = 'destination-out';
    wsCtx.beginPath();
    wsCtx.moveTo(256, 250);
    wsCtx.arc(256, 250, 198, -Math.PI * 0.5 - 0.96, -Math.PI * 0.5 + 0.96);
    wsCtx.closePath();
    wsCtx.fill();
    wsCtx.restore();

    // Draw crisp tiny refractive rain beads with fine specular highlights (never fat soap bubbles!)
    for (const gd of glassDrops) {
      if (gd.cleared) continue;
      // Subtle vertical trail behind larger moving beads
      if (gd.r > 2.1) {
        wsCtx.beginPath();
        wsCtx.moveTo(gd.x, gd.y);
        wsCtx.lineTo(gd.x, gd.y - gd.r * 3.8);
        wsCtx.strokeStyle = 'rgba(200, 224, 250, 0.22)';
        wsCtx.lineWidth = 1.0;
        wsCtx.stroke();
      }
      wsCtx.beginPath();
      wsCtx.ellipse(gd.x, gd.y, gd.r * 0.72, gd.r * 1.18, 0, 0, Math.PI * 2);
      wsCtx.fillStyle = 'rgba(198, 222, 248, 0.36)';
      wsCtx.fill();
      wsCtx.strokeStyle = 'rgba(10, 18, 30, 0.42)';
      wsCtx.lineWidth = 0.65;
      wsCtx.stroke();
      wsCtx.beginPath();
      wsCtx.arc(gd.x - gd.r * 0.2, gd.y - gd.r * 0.34, Math.max(0.6, gd.r * 0.28), 0, Math.PI * 2);
      wsCtx.fillStyle = 'rgba(255, 248, 228, 0.9)';
      wsCtx.fill();
    }
    wsDropsTex.needsUpdate = true;
  };

  const attachToWindscreen = (targetMesh: THREE.Mesh) => {
    wsDropsMesh = targetMesh;
    wsDropsMesh.material = wsDropsMat;
    wsDropsMesh.visible = group.visible;
  };

  const setVisible = (visible: boolean) => {
    group.visible = visible;
    wsDropsMesh.visible = visible;
    if (visible) {
      wsRedrawTimer = 0;
      drawWindscreen();
    }
  };

  const update = (
    dt: number,
    simTime: number,
    playerX: number,
    playerZ: number,
    playerHeading: number,
    playerSpeed: number,
    wiperAngle: number
  ) => {
    if (!group.visible) return;

    // Update falling rain streaks wrapped tightly around player corridor
    const pArr = (streakGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const windDriftX = -0.32;
    const speedBonus = Math.abs(playerSpeed) * 0.25;
    for (let i = 0; i < streakCount; i++) {
      const d = drops[i];
      d.y -= (d.speed + speedBonus) * dt;
      d.x += windDriftX * dt;
      d.z += playerSpeed * dt * 0.35;
      if (d.y < 0) {
        d.y += 14;
        d.x = (rng() - 0.5) * 26;
        d.z = (rng() - 0.5) * 42;
      }
      if (d.z > 20) d.z -= 42;
      if (d.z < -22) d.z += 42;
      const wx = playerX + d.x;
      const wz = playerZ - 8 + d.z;
      const idx = i * 6;
      pArr[idx] = wx - windDriftX * 0.04;
      pArr[idx + 1] = d.y + d.len;
      pArr[idx + 2] = wz;
      pArr[idx + 3] = wx;
      pArr[idx + 4] = d.y;
      pArr[idx + 5] = wz;
    }
    (streakGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Snap pooled lamp rain curtains to the nearest 5 pole pairs ahead of player (every 28m matching real poles!)
    const basePoleZ = Math.floor((playerZ - 8) / 28) * 28 + 8;
    let poolIdx = 0;
    for (let k = 0; k < 5; k++) {
      const pz = basePoleZ - k * 28;
      for (const side of [-1, 1]) {
        const mesh = lampCurtainPool[poolIdx++];
        if (pz <= 8 && pz >= -608) {
          mesh.visible = true;
          mesh.position.set(side * 4.5, 3.85, pz);
        } else {
          mesh.visible = false;
        }
      }
    }

    // Update tiny expanding ripple rings directly ahead on wet road
    for (let i = 0; i < ringCount; i++) {
      const r = rings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        r.age -= r.duration;
        r.x = (rng() - 0.5) * (roadHalfWidth * 1.88);
        r.z = (rng() - 0.5) * 28 - 5;
      }
      const life = r.age / r.duration;
      ringLifeArr[i] = life;
      const s = 0.032 + life * r.maxScale;
      dummy.position.set(r.x, 0.02, playerZ - 8 + r.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      ringInst.setMatrixAt(i, dummy.matrix);
    }
    ringInst.instanceMatrix.needsUpdate = true;
    ringLifeAttr.needsUpdate = true;

    // Update wet reflection shader uniforms
    wetMat.uniforms.uTime.value = simTime;
    wetMat.uniforms.uPlayerPos.value.set(playerX, playerZ);
    wetMat.uniforms.uPlayerHeading.value = playerHeading;

    // Update windscreen clinging drops + wiper sweep clearing (~15 Hz refresh)
    // NOTE: invert wiperAngle sign because Three.js +rotation.z tilts blade LEFT while canvas +x is RIGHT!
    const canvasWiperAngle = -wiperAngle;
    wsRedrawTimer += dt;
    const minAng = Math.min(prevWiperAngle, canvasWiperAngle) - 0.09;
    const maxAng = Math.max(prevWiperAngle, canvasWiperAngle) + 0.09;
    prevWiperAngle = canvasWiperAngle;

    for (const gd of glassDrops) {
      if (gd.distFromPivot < 198 && gd.angleFromPivot >= minAng && gd.angleFromPivot <= maxAng) {
        gd.cleared = true;
        gd.regrow = 1.6 + rng() * 2.6;
      } else if (gd.cleared) {
        gd.regrow -= dt;
        if (gd.regrow <= 0) {
          gd.cleared = false;
        }
      } else {
        gd.y += gd.vy * dt * (0.25 + Math.abs(playerSpeed) * 0.06);
        if (gd.y > 246) gd.y = 14 + rng() * 32;
        const dx = gd.x - 256;
        const dy = 250 - gd.y;
        gd.angleFromPivot = Math.atan2(dx, Math.max(1, dy));
        gd.distFromPivot = Math.hypot(dx, dy);
      }
    }

    if (wsRedrawTimer >= 0.065) {
      wsRedrawTimer = 0;
      drawWindscreen();
    }
  };

  return {
    group,
    wetReflectionPlane,
    wsDropsMesh,
    setVisible,
    update,
    attachToWindscreen,
    dispose: () => {
      streakGeo.dispose();
      streakMat.dispose();
      lampCurtainTex.dispose();
      lampCurtainMat.dispose();
      curtainGeo.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      wetGeo.dispose();
      wetMat.dispose();
      wsDropsTex.dispose();
      wsDropsMat.dispose();
    },
  };
}
