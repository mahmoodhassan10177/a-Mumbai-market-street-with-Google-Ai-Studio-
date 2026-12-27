import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BazaarAudio } from './audio';
import { createAutoRickshaw, type RickshawRig } from './models';
import { createTextureLibrary, type TextureLibrary } from './textures';
import type { CameraViewMode, GamePhase, HudSnapshot } from './types';
import { buildBazaarWorld, ROAD_HALF_WIDTH, STREET_LENGTH, type BazaarWorld } from './worldBuilder';

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BazaarGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private textures: TextureLibrary;
  private world: BazaarWorld;
  private rickshaw: RickshawRig;
  private audio: BazaarAudio;
  private isSoftwareGl: boolean;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private phase: GamePhase = 'title';
  private viewMode: CameraViewMode = 'behind';
  private frameId = 0;
  private lastTs = 0;
  private simTime = 0;
  private elapsedRunSec = 0;
  private hudEmitTimer = 0;
  private disposed = false;

  // Player rickshaw physics state
  private px = 0.0;
  private pz = 2.0;
  private heading = 0.0; // 0 = facing -Z down the street!
  private speed = 0.0; // m/s (+ = forward)
  private steerAngle = 0.0;
  private bodyRoll = 0.0;
  private bodyPitch = 0.0;
  private garlandSway = 0.0;
  private wheelSpin = 0.0;
  private hitstopTimer = 0.0;
  private shakeIntensity = 0.0;
  private bumps = 0;
  private bumpCooldown = 0.0;
  private pigeonsStartled = 0;
  private hornTimer = 0.0;
  private nearCow = false;

  // Camera smoothing state
  private camPosCurrent = new THREE.Vector3(3.8, 2.3, 6.2);
  private camLookCurrent = new THREE.Vector3(0, 1.35, -8.0);
  private titleOrbitAngle = 0;

  // Input state
  private keysHeld = new Set<string>();
  private keydownHandler: (e: KeyboardEvent) => void;
  private keyupHandler: (e: KeyboardEvent) => void;
  private blurHandler: () => void;
  private resizeHandler: () => void;
  private contextLostHandler: (e: Event) => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();
    this.audio = new BazaarAudio();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xde9e68);
    this.scene.fog = new THREE.FogExp2(0xd89660, 0.0044);

    // Mandatory Studio PMREM environment map for chrome, brass & glass highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.12, 1000);
    this.camera.position.copy(this.camPosCurrent);

    // Golden-hour Mumbai 3-point atmospheric lighting rig
    const hemi = new THREE.HemisphereLight(0xffcb94, 0x3b2f45, 0.95);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffbd6b, 2.35);
    this.keyLight.position.set(-22, 19, -42);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.camera.left = -38;
    this.keyLight.shadow.camera.right = 38;
    this.keyLight.shadow.camera.top = 38;
    this.keyLight.shadow.camera.bottom = -38;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Subtle cool twilight bounce fill from opposite azimuth
    const fillLight = new THREE.DirectionalLight(0x8fa8d4, 0.52);
    fillLight.position.set(18, 12, 24);
    this.scene.add(fillLight);

    // Textures & world
    this.textures = createTextureLibrary(this.renderer);
    this.world = buildBazaarWorld(this.scene, this.textures);

    // Hero player auto rickshaw
    this.rickshaw = createAutoRickshaw(this.textures);
    this.rickshaw.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.rickshaw.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    this.keydownHandler = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.keyupHandler = (e: KeyboardEvent) => this.handleKeyUp(e);
    this.blurHandler = () => {
      this.keysHeld.clear();
    };
    this.resizeHandler = () => this.handleResize();
    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);
    window.addEventListener('blur', this.blurHandler);
    window.addEventListener('resize', this.resizeHandler);
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);

    // Expose tiny debug hook for automated visual verification of every camera view
    (window as unknown as Record<string, unknown>).__BAZAAR_GAME__ = {
      start: () => this.startDrive(),
      setView: (mode: CameraViewMode) => this.setViewMode(mode),
      setPos: (x: number, z: number, speed = 8) => {
        this.px = x;
        this.pz = z;
        this.speed = speed;
        this.heading = 0;
        this.snapCameraImmediate();
      },
      honk: () => this.triggerHorn(),
      getState: () => ({
        phase: this.phase,
        viewMode: this.viewMode,
        x: this.px,
        z: this.pz,
        speedKmh: Math.round(Math.abs(this.speed) * 3.6),
        pigeonsStartled: this.pigeonsStartled,
        bumps: this.bumps,
      }),
    };

    this.emitHud();
    this.lastTs = performance.now();
    this.scheduleNextFrame();
  }

  startDrive() {
    this.audio.unlock();
    if (this.phase === 'finished') {
      this.resetRun();
    }
    this.phase = 'playing';
    this.snapCameraImmediate();
    this.emitHud();
  }

  resetRun() {
    this.px = 0.0;
    this.pz = 2.0;
    this.heading = 0.0;
    this.speed = 0.0;
    this.steerAngle = 0.0;
    this.bodyRoll = 0.0;
    this.bodyPitch = 0.0;
    this.garlandSway = 0.0;
    this.elapsedRunSec = 0;
    this.bumps = 0;
    this.pigeonsStartled = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.nearCow = false;
    this.rickshaw.root.position.set(this.px, 0, this.pz);
    this.rickshaw.root.rotation.set(0, 0, 0);

    // Reset pigeons so flocks can scatter again on replay!
    for (const p of this.world.pigeons) {
      p.flying = false;
      p.flightTime = 0;
      p.startleCounted = false;
      p.vel.set(0, 0, 0);
      p.root.position.copy(p.homePos);
      p.root.rotation.set(0, Math.random() * Math.PI * 2, 0);
      p.wingL.rotation.z = 0;
      p.wingR.rotation.z = 0;
    }

    this.phase = 'playing';
    this.snapCameraImmediate();
    this.emitHud();
  }

  togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.keysHeld.clear();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.emitHud();
    }
  }

  setViewMode(mode: CameraViewMode) {
    this.viewMode = mode;
    this.rickshaw.driverFigure.visible = mode !== 'driver';
    this.snapCameraImmediate();
    this.emitHud();
  }

  toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  triggerHorn() {
    this.audio.unlock();
    this.audio.playHorn();
    this.hornTimer = 0.35;
    // Startle nearby pigeon flocks within 32m ahead!
    this.startlePigeonsNear(this.px, this.pz, 34);
    // Gentle cow reaction if close
    for (const cow of this.world.cows) {
      const dist = Math.hypot(cow.x - this.px, cow.z - this.pz);
      if (dist < 22 && cow.mooCooldown <= 0) {
        this.audio.playCowMoo();
        cow.mooCooldown = 4.5;
        cow.walkDir = cow.x < this.px ? -1 : 1;
        cow.speed = Math.max(cow.speed, 1.15);
      }
    }
    this.emitHud();
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startDrive();
      return;
    }

    if (code === 'Digit1') {
      this.setViewMode('behind');
      return;
    }
    if (code === 'Digit2') {
      this.setViewMode('driver');
      return;
    }
    if (code === 'Digit3') {
      this.setViewMode('side');
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      this.togglePause();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if ((code === 'Space' || code === 'KeyH') && this.phase === 'playing') {
      this.triggerHorn();
      return;
    }
    if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'finished')) {
      this.resetRun();
      return;
    }

    this.keysHeld.add(code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keysHeld.delete(e.code);
  }

  private handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private startlePigeonsNear(x: number, z: number, radius: number) {
    let anyStarted = false;
    const triggeredFlocks = new Set<number>();
    for (const p of this.world.pigeons) {
      if (p.flying) continue;
      const dist = Math.hypot(p.root.position.x - x, p.root.position.z - z);
      if (dist < radius) {
        triggeredFlocks.add(p.flockId);
      }
    }
    for (const p of this.world.pigeons) {
      if (!p.flying && triggeredFlocks.has(p.flockId)) {
        p.flying = true;
        p.flightTime = 0;
        const sideSpread = (p.root.position.x >= x ? 1 : -1) * (1.8 + Math.random() * 2.8);
        p.vel.set(
          sideSpread + (Math.random() - 0.5) * 1.4,
          4.8 + Math.random() * 3.0,
          -6.5 - Math.random() * 4.5
        );
        if (!p.startleCounted) {
          p.startleCounted = true;
          this.pigeonsStartled += 1;
        }
        anyStarted = true;
      }
    }
    if (anyStarted) {
      this.audio.playPigeonFlutter();
    }
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTs) / 1000);
    this.lastTs = now;
    const dt = Math.min(rawDt, 0.05);

    if (this.phase !== 'paused') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.simTime += dt;
        this.updateWorld(dt);
        if (this.phase === 'playing') {
          this.updatePlayer(dt);
        }
      }
    }

    this.updateCamera(dt);
    this.updateLightingFollow();
    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updatePlayer(dt: number) {
    this.elapsedRunSec += dt;
    if (this.hornTimer > 0) this.hornTimer -= dt;
    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;
    if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);

    const throttle = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
    const brake = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown');
    const left = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft');
    const right = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight');

    const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.5, 9.0, dt);

    const maxSpeed = 13.8; // ~50 km/h lively Mumbai auto rickshaw!
    if (throttle) {
      this.speed += 7.2 * dt;
    } else if (brake) {
      if (this.speed > 0.3) {
        this.speed -= 14.0 * dt;
      } else {
        this.speed -= 4.2 * dt;
      }
    } else {
      // Natural rolling drag
      this.speed *= Math.exp(-1.75 * dt);
      if (Math.abs(this.speed) < 0.04) this.speed = 0;
    }
    this.speed = THREE.MathUtils.clamp(this.speed, -4.0, maxSpeed);

    // Three-wheeler turning kinematics (forward moves toward -Z when heading === 0)
    const speedFactor = Math.min(1, Math.abs(this.speed) / 3.0);
    const turnDir = this.speed >= 0 ? 1 : -1;
    this.heading += steerInput * 1.65 * speedFactor * turnDir * dt;
    // Soft self-aligning bias keeping player oriented generally along the 600m street
    this.heading = THREE.MathUtils.clamp(this.heading, -0.78, 0.78);
    if (steerInput === 0 && Math.abs(this.speed) > 0.4) {
      this.heading = THREE.MathUtils.damp(this.heading, 0, 1.35, dt);
    }

    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);
    this.px += fwdX * this.speed * dt;
    this.pz += fwdZ * this.speed * dt;

    // Gentle curb clamping so player never drives inside buildings
    const maxLat = ROAD_HALF_WIDTH - 0.85;
    if (this.px > maxLat) {
      this.px = maxLat;
      this.heading = Math.max(this.heading, -0.05);
      this.speed *= 0.94;
    } else if (this.px < -maxLat) {
      this.px = -maxLat;
      this.heading = Math.min(this.heading, 0.05);
      this.speed *= 0.94;
    }
    if (this.pz > 16) {
      this.pz = 16;
      this.speed = Math.max(0, this.speed);
    }

    // Collisions with roadside stalls
    for (const obs of this.world.obstacles) {
      const dx = this.px - obs.x;
      const dz = this.pz - obs.z;
      const minX = obs.rx + 0.68;
      const minZ = obs.rz + 1.15;
      if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
        const pushX = dx >= 0 ? 1 : -1;
        this.px = obs.x + pushX * (minX + 0.08);
        this.registerBump(0.55);
      }
    }

    // Collisions with traffic vehicles
    for (const t of this.world.traffic) {
      const dx = this.px - t.root.position.x;
      const dz = this.pz - t.z;
      const minX = t.radiusX + 0.66;
      const minZ = t.radiusZ + 1.18;
      if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
        const pushX = dx >= 0 ? 1 : -1;
        this.px = THREE.MathUtils.clamp(t.root.position.x + pushX * (minX + 0.1), -maxLat, maxLat);
        this.speed *= 0.35;
        this.registerBump(0.85);
      }
    }

    // Proximity & gentle nudge with sacred Zebu cows!
    this.nearCow = false;
    for (const cow of this.world.cows) {
      const dist = Math.hypot(this.px - cow.x, this.pz - cow.z);
      if (dist < 14) {
        this.nearCow = true;
      }
      if (dist < 1.85) {
        const nx = (this.px - cow.x) / Math.max(0.01, dist);
        this.px = THREE.MathUtils.clamp(cow.x + nx * 1.95, -maxLat, maxLat);
        this.speed *= 0.3;
        if (cow.mooCooldown <= 0) {
          this.audio.playCowMoo();
          cow.mooCooldown = 4.0;
        }
        this.registerBump(0.5);
      }
    }

    // Auto-startle pigeon flocks right in front of the moving rickshaw!
    if (Math.abs(this.speed) > 0.8) {
      this.startlePigeonsNear(this.px, this.pz - 6.5, 16.5);
    }

    // Animate rickshaw body roll, engine vibration, handlebar steering, garland sway & spinning wheels
    const vib = Math.sin(this.simTime * 36) * (0.004 + (throttle ? 0.005 : 0));
    const targetRoll = -steerInput * Math.min(1, Math.abs(this.speed) / 9) * 0.085;
    const targetPitch = throttle ? -0.025 : brake && this.speed > 1 ? 0.032 : 0;
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 7.5, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 7.5, dt);
    this.garlandSway = THREE.MathUtils.damp(
      this.garlandSway,
      steerInput * 0.24 + Math.sin(this.simTime * 4.2) * 0.04,
      6.0,
      dt
    );

    this.rickshaw.root.position.set(this.px, 0, this.pz);
    this.rickshaw.root.rotation.y = this.heading;
    this.rickshaw.body.position.y = vib;
    this.rickshaw.body.rotation.z = this.bodyRoll;
    this.rickshaw.body.rotation.x = this.bodyPitch;

    this.rickshaw.frontFork.rotation.y = this.steerAngle;
    this.rickshaw.handlebar.rotation.y = this.steerAngle * 0.75;
    this.rickshaw.garland.rotation.z = this.garlandSway;

    this.wheelSpin -= (this.speed / 0.28) * dt;
    this.rickshaw.frontWheel.rotation.x = this.wheelSpin;
    this.rickshaw.rearWheelL.rotation.x = this.wheelSpin;
    this.rickshaw.rearWheelR.rotation.x = this.wheelSpin;

    // Dashboard speedometer needle rotation
    const speedRatio = Math.abs(this.speed) / maxSpeed;
    this.rickshaw.speedoNeedle.rotation.z = THREE.MathUtils.lerp(2.25, -2.25, Math.min(1, speedRatio));
    this.rickshaw.brakeLightMat.emissiveIntensity = brake ? 2.4 : 0.55;

    // Subtle audio engine scaling
    this.audio.updateEngine(speedRatio, throttle, true);

    // Check 600m finish arch!
    if (this.pz <= -STREET_LENGTH) {
      this.phase = 'finished';
      this.speed = 0;
      this.keysHeld.clear();
      this.audio.playFinishChime();
      this.emitHud();
    }
  }

  private registerBump(strength: number) {
    if (this.bumpCooldown > 0) return;
    this.bumpCooldown = 0.65;
    this.bumps += 1;
    this.shakeIntensity = Math.min(0.45, strength * 0.42);
    this.hitstopTimer = strength > 0.7 ? 0.04 : 0.0;
    this.audio.playBump(strength);
  }

  private updateWorld(dt: number) {
    // 1. Keep sky dome & floating golden dust centered softly around player
    this.world.skyDome.position.set(this.px, 0, this.pz);
    this.world.dustPoints.position.set(0, 0, this.pz - 18);

    // 2. Pedestrians walking along sidewalks & crossing gently
    for (const w of this.world.walkers) {
      if (w.mode === 'vendor') {
        w.rig.armR.rotation.x = Math.sin(this.simTime * 1.8 + w.rig.phase) * 0.18 - 0.35;
        continue;
      }
      if (w.mode === 'sidewalk') {
        w.z += w.dir * w.speed * dt;
        if (w.z > w.maxZ) {
          w.dir = -1;
          w.rig.root.rotation.y = Math.PI;
        } else if (w.z < w.minZ) {
          w.dir = 1;
          w.rig.root.rotation.y = 0;
        }
        w.rig.root.position.set(w.x, 0.15, w.z);
      } else {
        // Gentle crosswalk strollers
        w.x += w.dir * w.speed * dt;
        if (w.x > 5.0) {
          w.dir = -1;
          w.rig.root.rotation.y = -Math.PI / 2;
        } else if (w.x < -5.0) {
          w.dir = 1;
          w.rig.root.rotation.y = Math.PI / 2;
        }
        w.rig.root.position.set(w.x, 0, w.z);
      }
      const g = Math.sin(this.simTime * 5.2 + w.rig.phase);
      w.rig.legL.rotation.x = g * 0.36;
      w.rig.legR.rotation.x = -g * 0.36;
      w.rig.armL.rotation.x = -g * 0.28;
      w.rig.armR.rotation.x = g * 0.28;
    }

    // 3. Sacred Zebu Cows (slow, calm, swaying tail & brass bell)
    for (const cow of this.world.cows) {
      if (cow.mooCooldown > 0) cow.mooCooldown -= dt;
      if (cow.walking || cow.speed > 0.01) {
        cow.x += cow.walkDir * cow.speed * dt;
        if (cow.x > 3.6) cow.walkDir = -1;
        if (cow.x < -3.6) cow.walkDir = 1;
        cow.rig.root.position.set(cow.x, 0, cow.z);
        cow.rig.root.rotation.y = cow.walkDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        const step = Math.sin(this.simTime * 2.8 + cow.rig.phase);
        cow.rig.legs[0].rotation.x = step * 0.22;
        cow.rig.legs[1].rotation.x = -step * 0.22;
        cow.rig.legs[2].rotation.x = -step * 0.22;
        cow.rig.legs[3].rotation.x = step * 0.22;
      }
      cow.rig.tail.rotation.z = Math.sin(this.simTime * 2.1 + cow.rig.phase) * 0.28;
      cow.rig.head.rotation.x = Math.sin(this.simTime * 1.1 + cow.rig.phase) * 0.08 + 0.06;
      cow.rig.bell.rotation.z = Math.sin(this.simTime * 4.5) * 0.14;
    }

    // 4. Flocks of Pigeons pecking on road -> soaring wildly upward with flapping wings!
    for (const p of this.world.pigeons) {
      if (!p.flying) {
        p.peckPhase += dt * 4.2;
        const peck = Math.max(0, Math.sin(p.peckPhase));
        p.body.rotation.x = peck * 0.42;
        p.wingL.rotation.z = 0;
        p.wingR.rotation.z = 0;
      } else {
        p.flightTime += dt;
        p.flapPhase += dt * 24.0;
        const flap = Math.sin(p.flapPhase) * 1.15;
        p.wingL.rotation.z = flap;
        p.wingR.rotation.z = -flap;
        p.body.rotation.x = -0.22;
        p.vel.x += Math.sin(p.flightTime * 2.4 + p.flockId) * 0.12;
        p.root.position.addScaledVector(p.vel, dt);
        p.root.rotation.y = Math.atan2(p.vel.x, p.vel.z);
        // Drift smoothly over the rooftops
        if (p.root.position.y > 22) {
          p.vel.y *= 0.92;
        }
      }
    }

    // 5. Ambient Traffic Vehicles (taxis, scooters, other auto rickshaws)
    for (const t of this.world.traffic) {
      t.z += t.dir * t.speed * dt;
      if (t.dir === -1 && t.z < -615) t.z = 22;
      if (t.dir === 1 && t.z > 25) t.z = -605;
      t.root.position.set(t.laneX, 0, t.z);
      const wSpin = -t.speed * dt * 2.8;
      for (const w of t.wheels) {
        w.rotation.x += wSpin;
      }
    }

    // 6. Gentle breeze sway on festive marigold banners
    this.world.marigoldStrings.forEach((str, i) => {
      str.rotation.x = Math.sin(this.simTime * 1.6 + i) * 0.045;
    });

    if (this.phase === 'title') {
      this.audio.updateEngine(0.05, false, false);
    }
  }

  private computeCameraPose(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    if (this.phase === 'title') {
      // Atmospheric hero golden-hour angle framing the parked rickshaw, Hindi boards, trees & pigeons
      this.titleOrbitAngle = Math.sin(this.simTime * 0.22) * 0.42;
      outPos.set(
        this.px + 2.85 + Math.sin(this.titleOrbitAngle) * 1.15,
        1.95 + Math.sin(this.simTime * 0.35) * 0.12,
        this.pz + 4.45
      );
      outLook.set(this.px - 0.15, 1.42, this.pz - 14.0);
      return;
    }

    if (this.viewMode === 'behind') {
      outPos.set(
        this.px - fwdX * 5.0 + rightX * 0.0,
        2.55,
        this.pz - fwdZ * 5.0 + rightZ * 0.0
      );
      outLook.set(
        this.px + fwdX * 14.0,
        1.48,
        this.pz + fwdZ * 14.0
      );
    } else if (this.viewMode === 'driver') {
      // Inside driver's cockpit looking straight over handlebar, fare meter, windshield & marigold garland!
      outPos.set(
        this.px + fwdX * 0.08,
        1.46 + this.rickshaw.body.position.y,
        this.pz + fwdZ * 0.08
      );
      outLook.set(
        this.px + fwdX * 22.0,
        1.32,
        this.pz + fwdZ * 22.0
      );
    } else {
      // Side profile view: smartly choose side with greater street clearance so camera never clips buildings!
      const sideSign = this.px > 1.2 ? -1 : 1;
      const desiredX = this.px + sideSign * 4.45;
      const clampedX = THREE.MathUtils.clamp(desiredX, -5.05, 5.05);
      outPos.set(
        clampedX,
        1.58,
        this.pz + 1.05
      );
      outLook.set(
        this.px + fwdX * 2.1,
        1.22,
        this.pz + fwdZ * 2.1
      );
    }
  }

  private snapCameraImmediate() {
    this.computeCameraPose(this.camPosCurrent, this.camLookCurrent);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);
  }

  private updateCamera(dt: number) {
    this.computeCameraPose(_camDesired, _lookAt);
    const lambda = this.viewMode === 'driver' ? 28.0 : 8.5;
    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, _camDesired.x, lambda, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, _camDesired.y, lambda, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, _camDesired.z, lambda, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, _lookAt.x, lambda + 2, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, _lookAt.y, lambda + 2, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, _lookAt.z, lambda + 2, dt);

    // Subtle decaying camera shake on bumps
    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.6;
    _camTarget.copy(this.camPosCurrent);
    _camTarget.x += sx;
    _camTarget.y += sy;

    // Speed-sensitive FOV widening
    const targetFov =
      this.viewMode === 'driver'
        ? 68 + Math.abs(this.speed) * 0.55
        : this.viewMode === 'side'
        ? 54
        : 58 + Math.abs(this.speed) * 0.65;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5.5, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(_camTarget);
    this.camera.lookAt(this.camLookCurrent);
  }

  private updateLightingFollow() {
    this.keyLight.position.set(this.px - 22, 19, this.pz - 42);
    this.keyLight.target.position.set(this.px, 0, this.pz - 12);
    this.keyLight.target.updateMatrixWorld();
  }

  private emitHud() {
    const distM = THREE.MathUtils.clamp(Math.round(-this.pz), 0, STREET_LENGTH);
    this.onHudUpdate({
      phase: this.phase,
      viewMode: this.viewMode,
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      distanceM: distM,
      totalDistanceM: STREET_LENGTH,
      elapsedSec: this.elapsedRunSec,
      bumps: this.bumps,
      pigeonsStartled: this.pigeonsStartled,
      muted: this.audio.isMuted(),
      hornActive: this.hornTimer > 0,
      nearCow: this.nearCow,
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.keydownHandler);
    window.removeEventListener('keyup', this.keyupHandler);
    window.removeEventListener('blur', this.blurHandler);
    window.removeEventListener('resize', this.resizeHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.audio.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
