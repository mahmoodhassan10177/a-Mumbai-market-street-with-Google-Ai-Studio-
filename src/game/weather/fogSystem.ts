import * as THREE from 'three';
import type { TextureLibrary } from '../textures';
import { createTrafficVehicleModel, type TrafficRig } from '../parts/traffic';

export interface FogTruckSystem {
  group: THREE.Group;
  trucks: TrafficRig[];
  headlightBeams: THREE.Group[];
  setVisible: (visible: boolean) => void;
  update: (dt: number) => void;
}

/**
 * Dedicated FOG system helper:
 * Places 3 heavy Indian goods trucks that stay hidden in SUN/RAIN and slowly
 * emerge out of the thick pale 7 AM winter morning fog with glowing amber fog lamps!
 */
export function createFogTruckSystem(textures: TextureLibrary): FogTruckSystem {
  const group = new THREE.Group();
  group.visible = false;

  const trucks: TrafficRig[] = [];
  const headlightBeams: THREE.Group[] = [];

  const specs: { laneX: number; z: number; speed: number }[] = [
    { laneX: -2.25, z: -56, speed: 3.1 },
    { laneX: -2.35, z: -182, speed: 3.4 },
    { laneX: -2.2, z: -332, speed: 2.9 },
  ];

  // Shared soft volumetric warm-amber headlight beam material
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 128;
  beamCanvas.height = 256;
  const bCtx = beamCanvas.getContext('2d')!;
  const grad = bCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 224, 152, 0.58)');
  grad.addColorStop(0.35, 'rgba(255, 212, 130, 0.22)');
  grad.addColorStop(1, 'rgba(255, 200, 110, 0)');
  bCtx.fillStyle = grad;
  bCtx.beginPath();
  bCtx.moveTo(48, 0);
  bCtx.lineTo(80, 0);
  bCtx.lineTo(126, 256);
  bCtx.lineTo(2, 256);
  bCtx.closePath();
  bCtx.fill();
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  beamTex.colorSpace = THREE.SRGBColorSpace;

  // Soft radial headlamp halo texture (never a flat hard peach disc!)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d')!;
  const hGrad = hCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  hGrad.addColorStop(0, 'rgba(255, 250, 224, 0.98)');
  hGrad.addColorStop(0.22, 'rgba(255, 218, 132, 0.68)');
  hGrad.addColorStop(0.55, 'rgba(255, 190, 92, 0.20)');
  hGrad.addColorStop(1, 'rgba(255, 175, 70, 0.0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  specs.forEach((spec, idx) => {
    const truck = createTrafficVehicleModel(textures, 'truck', 900 + idx * 43);
    truck.laneX = spec.laneX;
    truck.z = spec.z;
    truck.dir = 1; // oncoming toward player out of the fog!
    truck.speed = spec.speed;
    truck.root.position.set(spec.laneX, 0, spec.z);
    truck.root.rotation.y = Math.PI;

    // Twin fog-piercing headlamp glows + road scatter pools
    const beamGroup = new THREE.Group();
    for (const sx of [-0.76, 0.76]) {
      const cone = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 14.5), beamMat);
      cone.rotation.x = -Math.PI / 2 + 0.06;
      cone.position.set(sx, 0.36, -10.2);
      beamGroup.add(cone);

      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), haloMat);
      halo.position.set(sx, 0.96, -3.18);
      halo.rotation.y = Math.PI;
      beamGroup.add(halo);
    }
    truck.root.add(beamGroup);
    headlightBeams.push(beamGroup);

    group.add(truck.root);
    trucks.push(truck);
  });

  return {
    group,
    trucks,
    headlightBeams,
    setVisible: (v: boolean) => {
      group.visible = v;
    },
    update: (dt: number) => {
      if (!group.visible) return;
      for (const t of trucks) {
        t.z += t.dir * t.speed * dt;
        if (t.z > 24) t.z = -590;
        t.root.position.set(t.laneX, 0, t.z);
        const wSpin = -t.speed * dt * 2.4;
        for (const w of t.wheels) w.rotation.x += wSpin;
      }
    },
  };
}
