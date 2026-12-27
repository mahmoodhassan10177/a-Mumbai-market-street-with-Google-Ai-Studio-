import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BazaarAudio } from './audio';
import { createAutoRickshawModel, type AutoRickshawRig } from './parts/autoRickshaw';
import { createTextureLibrary, type TextureLibrary } from './textures';
import type { CameraViewMode, GamePhase, HudSnapshot, QualityMode, WeatherMode } from './types';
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
  private hemiLight: THREE.HemisphereLight;
  private coolShadeFill: THREE.DirectionalLight;
  private nightCamLight: THREE.DirectionalLight;
  private headlightPoint: THREE.PointLight;
  private textures: TextureLibrary;
  private world: BazaarWorld;
  private rickshaw: AutoRickshawRig;
  private audio: BazaarAudio;
  private isSoftwareGl: boolean;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private phase: GamePhase = 'title';
  private viewMode: CameraViewMode = 'behind';
  private qualityMode: QualityMode = 'play';
  private weatherMode: WeatherMode = 'sun';
  private fps = 60;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private frameId = 0;
  private lastTs = 0;
  private simTime = 0;
  private elapsedRunSec = 0;
  private hudEmitTimer = 0;
  private disposed = false;

  // Player physics
  private px = 0.0;
  private pz = 2.0;
  private heading = 0.0;
  private speed = 0.0;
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

  // Camera smoothing
  private camPosCurrent = new THREE.Vector3(2.85, 1.95, 6.45);
  private camLookCurrent = new THREE.Vector3(-0.15, 1.42, -12.0);

  // Inputs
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
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xda9b66);
    this.scene.fog = new THREE.FogExp2(0xd49462, 0.0045);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.12, 1000);
    this.camera.position.copy(this.camPosCurrent);

    // One low warm sun + cool blue-violet shade Hemisphere fill for crisp warm-vs-cool contrast!
    this.hemiLight = new THREE.HemisphereLight(0x6e95cc, 0x3b2c2a, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffae52, 2.6);
    this.keyLight.position.set(-28, 16, -48);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 155;
    this.keyLight.shadow.camera.left = -42;
    this.keyLight.shadow.camera.right = 42;
    this.keyLight.shadow.camera.top = 42;
    this.keyLight.shadow.camera.bottom = -42;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Subtle cool sky bounce fill from shaded side
    this.coolShadeFill = new THREE.DirectionalLight(0x7096cf, 0.52);
    this.coolShadeFill.position.set(22, 14, 20);
    this.scene.add(this.coolShadeFill);

    // Soft camera-following front night fill light (off in SUN, prevents flat grey people/cows at night!)
    this.nightCamLight = new THREE.DirectionalLight(0x9fbce8, 0.0);
    this.nightCamLight.position.set(0, 6, 12);
    this.scene.add(this.nightCamLight);
    this.scene.add(this.nightCamLight.target);

    this.textures = createTextureLibrary(this.renderer);
    this.world = buildBazaarWorld(this.scene, this.textures);

    this.rickshaw = createAutoRickshawModel(this.textures, 0xe09e06, 0x161719, true);
    this.rickshaw.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.rickshaw.root);

    // Connect rain system directly to cockpit windscreen drops mesh
    this.world.rainSystem.attachToWindscreen(this.rickshaw.cockpit.wsDropsMesh);

    // Warm forward headlight throw illuminating people, cows & asphalt right ahead in FOG/RAIN
    this.headlightPoint = new THREE.PointLight(0xffcb78, 0.0, 26, 1.4);
    this.headlightPoint.position.set(0, 1.1, -3.5);
    this.rickshaw.root.add(this.headlightPoint);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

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

    // Test & screenshot helper hook
    (window as unknown as Record<string, unknown>).__BAZAAR_GAME__ = {
      start: () => this.startDrive(),
      setView: (mode: CameraViewMode) => this.setViewMode(mode),
      setQuality: (mode: QualityMode) => this.setQualityMode(mode),
      setWeather: (mode: WeatherMode) => this.setWeatherMode(mode),
      setPos: (x: number, z: number, speed = 8) => {
        this.px = x;
        this.pz = z;
        this.speed = speed;
        this.heading = 0;
        this.rickshaw.root.position.set(this.px, 0, this.pz);
        this.rickshaw.root.rotation.set(0, 0, 0);
        this.nearCow = this.world.cows.some(
          (cow) => Math.hypot(this.px - cow.x, this.pz - cow.z) < 14
        );
        this.updateWorld(0.016);
        this.updateLightingFollow();
        this.snapCameraImmediate();
        this.emitHud();
      },
      renderNow: () => {
        this.updateLightingFollow();
        this.renderer.render(this.scene, this.camera);
      },
      honk: () => this.triggerHorn(),
      getState: () => ({
        phase: this.phase,
        viewMode: this.viewMode,
        qualityMode: this.qualityMode,
        weatherMode: this.weatherMode,
        fps: this.fps,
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

  setQualityMode(mode: QualityMode) {
    this.qualityMode = mode;
    const isCinema = mode === 'cinema';
    this.world.cinemaShafts.visible = isCinema && this.weatherMode === 'sun';
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCinema ? 2.0 : 1.5));
      this.keyLight.shadow.mapSize.width = isCinema ? 4096 : 2048;
      this.keyLight.shadow.mapSize.height = isCinema ? 4096 : 2048;
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
    this.applyWeatherParams(this.weatherMode);
    this.emitHud();
  }

  setWeatherMode(mode: WeatherMode) {
    if (this.weatherMode === mode) return;
    this.weatherMode = mode;
    this.applyWeatherParams(mode);
    this.emitHud();
  }

  cycleWeatherMode() {
    const order: WeatherMode[] = ['sun', 'fog', 'rain'];
    const next = order[(order.indexOf(this.weatherMode) + 1) % order.length];
    this.setWeatherMode(next);
  }

  private applyWeatherParams(mode: WeatherMode) {
    const isCinema = this.qualityMode === 'cinema';
    const sky = this.world.skyMat.uniforms;

    if (mode === 'sun') {
      // Exact restore of original 7 SUN golden-hour look!
      this.scene.background = new THREE.Color(0xda9b66);
      this.scene.fog = new THREE.FogExp2(0xd49462, isCinema ? 0.004 : 0.0045);
      this.scene.environmentIntensity = 1.0;
      this.renderer.toneMappingExposure = isCinema ? 1.08 : 1.05;

      this.hemiLight.color.setHex(0x6e95cc);
      this.hemiLight.groundColor.setHex(0x3b2c2a);
      this.hemiLight.intensity = 0.72;

      this.keyLight.color.setHex(0xffae52);
      this.keyLight.intensity = 2.6;

      this.coolShadeFill.color.setHex(0x7096cf);
      this.coolShadeFill.intensity = 0.52;
      this.nightCamLight.intensity = 0.0;
      this.headlightPoint.intensity = 0.0;

      sky.uSunDir.value.set(-0.22, 0.145, -0.96).normalize();
      sky.uZenith.value.setRGB(0.11, 0.17, 0.36);
      sky.uMidSky.value.setRGB(0.58, 0.38, 0.34);
      sky.uHorizon.value.setRGB(0.88, 0.56, 0.31);
      sky.uCloudColor.value.setRGB(0.86, 0.52, 0.3);
      sky.uCloudStrength.value = 0.2;
      sky.uSunGlowColor.value.setRGB(0.95, 0.62, 0.26);
      sky.uSunDiscColor.value.setRGB(1.0, 0.88, 0.62);
      sky.uSunPower.value = 14.0;
      sky.uSunGlowStrength.value = 0.52;
      sky.uSunDiscStrength.value = 1.1;

      this.world.cinemaShafts.visible = isCinema;
      this.world.dustPoints.visible = true;
      this.world.lampHalos.visible = false;
      this.world.lampHaloMat.opacity = 0.56;
      this.world.lampBulbMat.emissiveIntensity = 1.5;
      this.world.shopInteriorMats.forEach((m) => {
        m.emissiveIntensity = 0.24;
      });
      this.world.shopBoardMats.forEach((m) => {
        m.emissiveIntensity = 0.0;
      });
      this.world.fogTrucks.setVisible(false);
      this.world.rainSystem.setVisible(false);
      this.rickshaw.headlightBeam.visible = false;
      this.rickshaw.headlightMat.emissiveIntensity = 1.5;
      this.rickshaw.cockpit.wiper.rotation.z = -0.58;
      this.world.traffic.forEach((t) => {
        t.headlightBeam.visible = false;
      });
      this.world.walkers.forEach((w) => {
        w.rig.umbrella.visible = false;
        w.rig.armR.rotation.x = 0;
        w.rig.armR.rotation.z = 0;
      });
      this.audio.setRainLevel(0);
    } else if (mode === 'fog') {
      // 8 FOG: Cold winter morning at 7 AM — thick pale mist hides far buildings, weak sun disc, headlights ON!
      this.scene.background = new THREE.Color(0xc2cbd4);
      this.scene.fog = new THREE.FogExp2(0xc0c9d2, 0.0295);
      this.scene.environmentIntensity = 0.48;
      this.renderer.toneMappingExposure = 0.94;

      this.hemiLight.color.setHex(0xc8d6e2);
      this.hemiLight.groundColor.setHex(0x4c545a);
      this.hemiLight.intensity = 0.85;

      this.keyLight.color.setHex(0xffe7c6);
      this.keyLight.intensity = 0.58;

      this.coolShadeFill.color.setHex(0x9fb3c6);
      this.coolShadeFill.intensity = 0.36;
      this.nightCamLight.intensity = 0.12;
      this.nightCamLight.color.setHex(0xd4e0ec);
      this.headlightPoint.intensity = 4.0;
      this.headlightPoint.distance = 22;
      this.headlightPoint.color.setHex(0xffd280);

      // Pale weak winter sun disc peeking faintly through thick 7 AM mist
      sky.uSunDir.value.set(-0.075, 0.155, -0.985).normalize();
      sky.uZenith.value.setRGB(0.58, 0.65, 0.72);
      sky.uMidSky.value.setRGB(0.68, 0.74, 0.79);
      sky.uHorizon.value.setRGB(0.76, 0.8, 0.82);
      sky.uCloudColor.value.setRGB(0.78, 0.81, 0.84);
      sky.uCloudStrength.value = 0.05;
      sky.uSunGlowColor.value.setRGB(0.92, 0.88, 0.76);
      sky.uSunDiscColor.value.setRGB(0.96, 0.91, 0.79);
      sky.uSunPower.value = 18.0;
      sky.uSunGlowStrength.value = 0.24;
      sky.uSunDiscStrength.value = 0.34;

      this.world.cinemaShafts.visible = false;
      this.world.dustPoints.visible = false;
      this.world.lampHalos.visible = true;
      this.world.lampHaloMat.opacity = 0.24;
      this.world.lampBulbMat.emissiveIntensity = 1.5;
      this.world.shopInteriorMats.forEach((m) => {
        m.emissiveIntensity = 0.42;
      });
      this.world.shopBoardMats.forEach((m) => {
        m.emissiveIntensity = 0.1;
      });
      this.world.fogTrucks.setVisible(true);
      this.world.rainSystem.setVisible(false);
      this.rickshaw.headlightBeam.visible = true;
      this.rickshaw.headlightMat.emissiveIntensity = 3.2;
      this.rickshaw.cockpit.wiper.rotation.z = -0.58;
      this.world.traffic.forEach((t) => {
        t.headlightBeam.visible = true;
      });
      this.world.walkers.forEach((w) => {
        w.rig.umbrella.visible = false;
        w.rig.armR.rotation.x = 0;
        w.rig.armR.rotation.z = 0;
      });
      this.audio.setRainLevel(0);
    } else {
      // 9 RAIN: 8:30 PM night post-downpour — moody dark wet street, glowing shops/boards, thin rain, tiny rings, umbrellas, wiper!
      this.scene.background = new THREE.Color(0x050912);
      this.scene.fog = new THREE.FogExp2(0x070d18, 0.0115);
      this.scene.environmentIntensity = 0.16;
      this.renderer.toneMappingExposure = 0.96;

      this.hemiLight.color.setHex(0x283e68);
      this.hemiLight.groundColor.setHex(0x160f0a);
      this.hemiLight.intensity = 0.34;

      this.keyLight.color.setHex(0x6082bc);
      this.keyLight.intensity = 0.28;

      this.coolShadeFill.color.setHex(0x2d4672);
      this.coolShadeFill.intensity = 0.18;

      // Soft gentle fill behind camera so people & cows stay dimensional (never flat grey, never nuclear white!)
      this.nightCamLight.color.setHex(0x88a2cc);
      this.nightCamLight.intensity = 0.22;
      this.headlightPoint.intensity = 7.2;
      this.headlightPoint.distance = 24;
      this.headlightPoint.color.setHex(0xffcf78);

      sky.uSunDir.value.set(-0.22, 0.145, -0.96).normalize();
      sky.uZenith.value.setRGB(0.012, 0.02, 0.048);
      sky.uMidSky.value.setRGB(0.025, 0.04, 0.08);
      sky.uHorizon.value.setRGB(0.058, 0.072, 0.125);
      sky.uCloudColor.value.setRGB(0.09, 0.12, 0.2);
      sky.uCloudStrength.value = 0.12;
      sky.uSunGlowStrength.value = 0.0;
      sky.uSunDiscStrength.value = 0.0;

      this.world.cinemaShafts.visible = false;
      this.world.dustPoints.visible = false;
      this.world.lampHalos.visible = true;
      this.world.lampHaloMat.opacity = 0.54;
      this.world.lampBulbMat.emissiveIntensity = 3.2;
      this.world.shopInteriorMats.forEach((m) => {
        m.emissiveIntensity = 1.68;
      });
      this.world.shopBoardMats.forEach((m) => {
        m.emissiveIntensity = 0.44;
      });
      this.world.fogTrucks.setVisible(false);
      this.world.rainSystem.setVisible(true);
      this.rickshaw.headlightBeam.visible = true;
      this.rickshaw.headlightMat.emissiveIntensity = 4.0;
      this.world.traffic.forEach((t) => {
        t.headlightBeam.visible = true;
      });
      this.world.walkers.forEach((w, idx) => {
        w.rig.umbrella.visible = w.mode !== 'vendor' && idx % 5 !== 0;
      });
      this.audio.setRainLevel(0.85);
    }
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

    for (const p of this.world.pigeons) {
      p.flying = false;
      p.flightTime = 0;
      p.startleCounted = false;
      p.vel.set(0, 0, 0);
      p.root.position.copy(p.homePos);
      p.root.rotation.set(0, Math.random() * Math.PI * 2, 0);
      p.wingL.rotation.set(0.18, 1.18, 1.38);
      p.wingR.rotation.set(0.18, -1.18, -1.38);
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
    this.startlePigeonsNear(this.px, this.pz, 34);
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
    if (code === 'Digit7') {
      this.setWeatherMode('sun');
      return;
    }
    if (code === 'Digit8') {
      this.setWeatherMode('fog');
      return;
    }
    if (code === 'Digit9') {
      this.setWeatherMode('rain');
      return;
    }
    if (code === 'KeyQ') {
      this.setQualityMode(this.qualityMode === 'play' ? 'cinema' : 'play');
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
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.qualityMode === 'cinema' ? 2.0 : 1.5));
    }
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
      if (Math.hypot(p.root.position.x - x, p.root.position.z - z) < radius) {
        triggeredFlocks.add(p.flockId);
      }
    }
    for (const p of this.world.pigeons) {
      if (!p.flying && triggeredFlocks.has(p.flockId)) {
        p.flying = true;
        p.flightTime = 0;
        const sideSpread = (p.root.position.x >= x ? 1 : -1) * (1.8 + Math.random() * 2.8);
        p.vel.set(sideSpread + (Math.random() - 0.5) * 1.4, 4.8 + Math.random() * 3.0, -6.5 - Math.random() * 4.5);
        if (!p.startleCounted) {
          p.startleCounted = true;
          this.pigeonsStartled += 1;
        }
        anyStarted = true;
      }
    }
    if (anyStarted) this.audio.playPigeonFlutter();
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTs) / 1000);
    this.lastTs = now;
    const dt = Math.min(rawDt, 0.05);

    this.fpsFrames += 1;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.45) {
      this.fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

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

    const maxSpeed = 13.8;
    if (throttle) {
      this.speed += 7.2 * dt;
    } else if (brake) {
      if (this.speed > 0.3) this.speed -= 14.0 * dt;
      else this.speed -= 4.2 * dt;
    } else {
      this.speed *= Math.exp(-1.75 * dt);
      if (Math.abs(this.speed) < 0.04) this.speed = 0;
    }
    this.speed = THREE.MathUtils.clamp(this.speed, -4.0, maxSpeed);

    const speedFactor = Math.min(1, Math.abs(this.speed) / 3.0);
    const turnDir = this.speed >= 0 ? 1 : -1;
    this.heading += steerInput * 1.65 * speedFactor * turnDir * dt;
    this.heading = THREE.MathUtils.clamp(this.heading, -0.78, 0.78);
    if (steerInput === 0 && Math.abs(this.speed) > 0.4) {
      this.heading = THREE.MathUtils.damp(this.heading, 0, 1.35, dt);
    }

    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);
    this.px += fwdX * this.speed * dt;
    this.pz += fwdZ * this.speed * dt;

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

    for (const obs of this.world.obstacles) {
      const dx = this.px - obs.x;
      const dz = this.pz - obs.z;
      const minX = obs.rx + 0.68;
      const minZ = obs.rz + 1.15;
      if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
        this.px = obs.x + (dx >= 0 ? 1 : -1) * (minX + 0.08);
        this.registerBump(0.55);
      }
    }

    for (const t of this.world.traffic) {
      const dx = this.px - t.root.position.x;
      const dz = this.pz - t.z;
      const minX = t.radiusX + 0.66;
      const minZ = t.radiusZ + 1.18;
      if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
        this.px = THREE.MathUtils.clamp(t.root.position.x + (dx >= 0 ? 1 : -1) * (minX + 0.1), -maxLat, maxLat);
        this.speed *= 0.35;
        this.registerBump(0.85);
      }
    }

    if (this.weatherMode === 'fog') {
      for (const ft of this.world.fogTrucks.trucks) {
        const dx = this.px - ft.root.position.x;
        const dz = this.pz - ft.z;
        const minX = ft.radiusX + 0.66;
        const minZ = ft.radiusZ + 1.18;
        if (Math.abs(dx) < minX && Math.abs(dz) < minZ) {
          this.px = THREE.MathUtils.clamp(ft.root.position.x + (dx >= 0 ? 1 : -1) * (minX + 0.1), -maxLat, maxLat);
          this.speed *= 0.35;
          this.registerBump(0.85);
        }
      }
    }

    this.nearCow = false;
    for (const cow of this.world.cows) {
      const dist = Math.hypot(this.px - cow.x, this.pz - cow.z);
      if (dist < 14) this.nearCow = true;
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

    if (Math.abs(this.speed) > 0.8) {
      this.startlePigeonsNear(this.px, this.pz - 6.5, 16.5);
    }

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
    this.rickshaw.cockpit.handlebar.rotation.y = this.steerAngle * 0.75;
    this.rickshaw.cockpit.garland.rotation.z = this.garlandSway;
    this.rickshaw.cockpit.charm.rotation.z = this.garlandSway * 1.45;

    this.wheelSpin -= (this.speed / 0.285) * dt;
    this.rickshaw.frontWheel.rotation.x = this.wheelSpin;
    this.rickshaw.rearWheelL.rotation.x = this.wheelSpin;
    this.rickshaw.rearWheelR.rotation.x = this.wheelSpin;

    const speedRatio = Math.abs(this.speed) / maxSpeed;
    this.rickshaw.cockpit.speedoNeedle.rotation.z = THREE.MathUtils.lerp(2.25, -2.25, Math.min(1, speedRatio));
    this.rickshaw.brakeLightMat.emissiveIntensity = brake ? 2.6 : 0.6;

    this.audio.updateEngine(speedRatio, throttle, true);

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
    this.world.skyDome.position.set(this.px, 0, this.pz);
    this.world.dustPoints.position.set(0, 0, this.pz - 18);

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
      if (w.rig.umbrella.visible) {
        w.rig.armR.rotation.x = -0.88 + g * 0.05;
        w.rig.armR.rotation.z = -0.18;
      } else {
        w.rig.armR.rotation.x = g * 0.28;
        w.rig.armR.rotation.z = 0;
      }
    }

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

    for (const p of this.world.pigeons) {
      if (!p.flying) {
        p.peckPhase += dt * 4.2;
        p.body.rotation.x = Math.max(0, Math.sin(p.peckPhase)) * 0.34;
        // Keep wings folded neatly against body while grounded
        p.wingL.rotation.set(0.18, 1.18, 1.38);
        p.wingR.rotation.set(0.18, -1.18, -1.38);
      } else {
        p.flightTime += dt;
        p.flapPhase += dt * 24.0;
        const flap = Math.sin(p.flapPhase) * 1.1;
        p.wingL.rotation.set(0, 0, flap);
        p.wingR.rotation.set(0, 0, -flap);
        p.body.rotation.x = -0.22;
        p.vel.x += Math.sin(p.flightTime * 2.4 + p.flockId) * 0.12;
        p.root.position.addScaledVector(p.vel, dt);
        p.root.rotation.y = Math.atan2(p.vel.x, p.vel.z);
        if (p.root.position.y > 22) p.vel.y *= 0.92;
      }
    }

    for (const t of this.world.traffic) {
      t.z += t.dir * t.speed * dt;
      if (t.dir === -1 && t.z < -615) t.z = 22;
      if (t.dir === 1 && t.z > 25) t.z = -605;
      t.root.position.set(t.laneX, 0, t.z);
      const wSpin = -t.speed * dt * 2.6;
      for (const w of t.wheels) w.rotation.x += wSpin;
    }

    this.world.marigoldStrings.forEach((str, i) => {
      str.rotation.x = Math.sin(this.simTime * 1.6 + i) * 0.045;
    });

    // Dynamic weather updates (fog trucks + rain streaks/ripples/reflections/wiper!)
    if (this.weatherMode === 'fog') {
      this.world.fogTrucks.update(dt);
    } else if (this.weatherMode === 'rain') {
      const wiperAngle = Math.sin(this.simTime * 2.55) * 0.96;
      this.rickshaw.cockpit.wiper.rotation.z = wiperAngle;
      this.world.rainSystem.update(
        dt,
        this.simTime,
        this.px,
        this.pz,
        this.heading,
        this.speed,
        wiperAngle
      );
    }

    if (this.phase === 'title') {
      this.audio.updateEngine(0.05, false, false);
    }
  }

  private computeCameraPose(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);

    if (this.phase === 'title') {
      const sway = Math.sin(this.simTime * 0.22) * 0.45;
      outPos.set(this.px + 2.85 + sway, 1.92 + Math.sin(this.simTime * 0.35) * 0.1, this.pz + 4.4);
      outLook.set(this.px - 0.15, 1.4, this.pz - 14.0);
      return;
    }

    if (this.viewMode === 'behind') {
      outPos.set(this.px - fwdX * 5.45, 2.42, this.pz - fwdZ * 5.45);
      outLook.set(this.px + fwdX * 14.0, 1.38, this.pz + fwdZ * 14.0);
    } else if (this.viewMode === 'driver') {
      outPos.set(this.px + fwdX * 0.08, 1.44 + this.rickshaw.body.position.y, this.pz + fwdZ * 0.08);
      outLook.set(this.px + fwdX * 22.0, 1.24, this.pz + fwdZ * 22.0);
    } else {
      const sideSign = this.px > 1.2 ? -1 : 1;
      const clampedX = THREE.MathUtils.clamp(this.px + sideSign * 3.85, -4.45, 4.45);
      outPos.set(clampedX, 1.38, this.pz + 0.95);
      outLook.set(this.px + fwdX * 1.2, 1.15, this.pz + fwdZ * 1.2);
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

    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.6;
    _camTarget.copy(this.camPosCurrent);
    _camTarget.x += sx;
    _camTarget.y += sy;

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
    this.keyLight.position.set(this.px - 28, 16, this.pz - 48);
    this.keyLight.target.position.set(this.px, 0, this.pz - 12);
    this.keyLight.target.updateMatrixWorld();

    // Soft light positioned behind camera shining gently forward so people & animals NEVER go flat grey at night!
    const camDirX = Math.sin(this.heading);
    const camDirZ = Math.cos(this.heading);
    this.nightCamLight.position.set(this.camera.position.x + camDirX * 2, this.camera.position.y + 3.5, this.camera.position.z + camDirZ * 2);
    this.nightCamLight.target.position.set(this.px, 1.0, this.pz - 12);
    this.nightCamLight.target.updateMatrixWorld();
  }

  private emitHud() {
    this.onHudUpdate({
      phase: this.phase,
      viewMode: this.viewMode,
      qualityMode: this.qualityMode,
      weatherMode: this.weatherMode,
      fps: this.fps,
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      distanceM: THREE.MathUtils.clamp(Math.round(-this.pz), 0, STREET_LENGTH),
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
