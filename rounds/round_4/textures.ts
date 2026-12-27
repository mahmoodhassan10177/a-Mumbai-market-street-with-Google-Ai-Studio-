import * as THREE from 'three';
import {
  asphaltDataUri,
  barkDataUri,
  pavementDataUri,
  plasterBrokenDataUri,
  plasterPaintedDataUri,
  woodPlanksDataUri,
} from './cc0Textures';

export interface ShopBoardSpec {
  hindi: string;
  english: string;
  subline: string;
  bg: string;
  border: string;
  accent: string;
  textColor: string;
  subColor: string;
  motif: 'chai' | 'flower' | 'spice' | 'pot' | 'sweet' | 'fruit' | 'cloth' | 'diya';
}

export const INVENTED_SHOPS: ShopBoardSpec[] = [
  {
    hindi: 'शर्मा चाय हाउस',
    english: 'SHARMA CHAI HOUSE',
    subline: 'अदरक इलायची · समोसा · बन मस्का',
    bg: '#1c4f44',
    border: '#f0b429',
    accent: '#e07a24',
    textColor: '#fff5d6',
    subColor: '#f5d27a',
    motif: 'chai',
  },
  {
    hindi: 'लक्ष्मी मिठाई भंडार',
    english: 'LAXMI MITHAI BHANDAR',
    subline: 'ताज़ा जलेबी · पेड़ा · शुद्ध घी',
    bg: '#7d1e24',
    border: '#f6c344',
    accent: '#f6c344',
    textColor: '#fff6e0',
    subColor: '#ffd98a',
    motif: 'sweet',
  },
  {
    hindi: 'आनंद फल एवं सब्जी',
    english: 'ANAND FRUIT & VEGETABLES',
    subline: 'ताज़ा आम · संतरा · केला',
    bg: '#e8c146',
    border: '#2d5016',
    accent: '#c43e1c',
    textColor: '#1f2e0f',
    subColor: '#4c3211',
    motif: 'fruit',
  },
  {
    hindi: 'कमल साड़ी केंद्र',
    english: 'KAMAL SAREE KENDRA',
    subline: 'बनारसी · पैठणी · कॉटन',
    bg: '#233262',
    border: '#f2b84b',
    accent: '#d94862',
    textColor: '#fff4dc',
    subColor: '#e8c97a',
    motif: 'cloth',
  },
  {
    hindi: 'मोहन मसाले वाले',
    english: 'MOHAN MASALA WALE',
    subline: 'हल्दी · मिर्च · गरम मसाला',
    bg: '#9a3619',
    border: '#f7d16c',
    accent: '#f7d16c',
    textColor: '#fff7e8',
    subColor: '#ffd485',
    motif: 'spice',
  },
  {
    hindi: 'सूरज बर्तन भंडार',
    english: 'SURAJ BARTAN BHANDAR',
    subline: 'पीतल · तांबा · स्टील के बर्तन',
    bg: '#264663',
    border: '#e8ad3a',
    accent: '#d98a2b',
    textColor: '#f7f3ea',
    subColor: '#f0cc7a',
    motif: 'pot',
  },
  {
    hindi: 'गीता फूल माला',
    english: 'GEETA PHOOL MALA',
    subline: 'गेंदा · गुलाब · मोगरा गजरा',
    bg: '#c74f12',
    border: '#ffe07a',
    accent: '#ffe07a',
    textColor: '#fff9e6',
    subColor: '#ffe8a8',
    motif: 'flower',
  },
  {
    hindi: 'राजेश किराना स्टोर',
    english: 'RAJESH KIRANA STORE',
    subline: 'चावल · दाल · तेल · चाय पत्ती',
    bg: '#f2e4c4',
    border: '#8c2d19',
    accent: '#235e3e',
    textColor: '#1f1c18',
    subColor: '#7a2c16',
    motif: 'spice',
  },
  {
    hindi: 'दीपक टेलर्स',
    english: 'DEEPAK TAILORS',
    subline: 'शर्ट · पैंट · कुर्ता सिलाई',
    bg: '#3f2839',
    border: '#ebb854',
    accent: '#d97236',
    textColor: '#fff5e0',
    subColor: '#f2c97d',
    motif: 'cloth',
  },
  {
    hindi: 'विजय हार्डवेयर',
    english: 'VIJAY HARDWARE',
    subline: 'पेंट · नल · बिजली का सामान',
    bg: '#1e3c5c',
    border: '#ed7d2b',
    accent: '#f2c14e',
    textColor: '#f5f0e6',
    subColor: '#f5c678',
    motif: 'pot',
  },
  {
    hindi: 'नटराज पान पैलेस',
    english: 'NATRAJ PAAN PALACE',
    subline: 'मीठा पान · बनारसी पान · ठंडाई',
    bg: '#1e5e32',
    border: '#f7d05b',
    accent: '#c9342c',
    textColor: '#fffbe6',
    subColor: '#ffe28f',
    motif: 'diya',
  },
  {
    hindi: 'अंबिका आभूषण',
    english: 'AMBIKA ABHUSHAN',
    subline: 'सोना · चाँदी · पारंपरिक गहने',
    bg: '#591624',
    border: '#f5cb5c',
    accent: '#f5cb5c',
    textColor: '#fff2cf',
    subColor: '#f5cb5c',
    motif: 'diya',
  },
  {
    hindi: 'शांति औषधालय',
    english: 'SHANTI AUSHADHALAY',
    subline: 'आयुर्वेदिक चूर्ण · तेल · काढ़ा',
    bg: '#eaf0e1',
    border: '#24663c',
    accent: '#c95a1e',
    textColor: '#193b25',
    subColor: '#4c5c40',
    motif: 'flower',
  },
  {
    hindi: 'भारत पुस्तक भंडार',
    english: 'BHARAT PUSTAK BHANDAR',
    subline: 'किताबें · कॉपी · कलम · मानचित्र',
    bg: '#31496b',
    border: '#f0b849',
    accent: '#e35d3b',
    textColor: '#fff7e6',
    subColor: '#ffd280',
    motif: 'diya',
  },
  {
    hindi: 'गोपाल डेयरी फार्म',
    english: 'GOPAL DAIRY',
    subline: 'ताज़ा दूध · दही · मक्खन · पनीर',
    bg: '#edf2f7',
    border: '#1c4d85',
    accent: '#d98a1f',
    textColor: '#16355e',
    subColor: '#7a4b12',
    motif: 'pot',
  },
  {
    hindi: 'तारक रेडियो एवं लैंप',
    english: 'TARAK RADIO & LAMPS',
    subline: 'पंखा · बल्ब · मरम्मत केंद्र',
    bg: '#382a1e',
    border: '#f0b429',
    accent: '#e85d22',
    textColor: '#fff3d4',
    subColor: '#f0c365',
    motif: 'diya',
  },
];

export interface TextureLibrary {
  asphalt: THREE.Texture;
  pavement: THREE.Texture;
  plasterBroken: THREE.Texture;
  plasterPainted: THREE.Texture;
  woodPlanks: THREE.Texture;
  bark: THREE.Texture;
  shopBoards: THREE.CanvasTexture[];
  awnings: THREE.CanvasTexture[];
  shutter: THREE.CanvasTexture;
  corrugated: THREE.CanvasTexture;
  leafGreen: THREE.CanvasTexture;
  leafGulmohar: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  plateFront: THREE.CanvasTexture;
  plateRear: THREE.CanvasTexture;
  fareMeter: THREE.CanvasTexture;
  speedoDial: THREE.CanvasTexture;
  roadBannerStart: THREE.CanvasTexture;
  roadBannerFinish: THREE.CanvasTexture;
  shopInterior: THREE.CanvasTexture[];
  sunShaft: THREE.CanvasTexture;
  dustMote: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createEmbeddedTexture(
  dataUri: string,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  srgb = true
): THREE.Texture {
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  img.onload = () => {
    tex.needsUpdate = true;
  };
  img.src = dataUri;
  if (img.complete) {
    tex.needsUpdate = true;
  }
  return tex;
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: ShopBoardSpec['motif'],
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  switch (motif) {
    case 'chai': {
      ctx.beginPath();
      ctx.roundRect(-r * 0.55, -r * 0.25, r * 1.1, r * 0.72, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r * 0.58, r * 0.1, r * 0.24, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.55);
      ctx.lineTo(r * 0.7, r * 0.55);
      ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.28, -r * 0.42);
        ctx.quadraticCurveTo(i * r * 0.28 + 6, -r * 0.62, i * r * 0.28 - 2, -r * 0.82);
        ctx.stroke();
      }
      break;
    }
    case 'flower': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, r * 0.34, r * 0.16, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#d94814';
      ctx.fill();
      break;
    }
    case 'sweet': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(r * 0.42, 0);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'fruit': {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.52, r * 0.6, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.42);
      ctx.quadraticCurveTo(r * 0.52, -r * 0.72, r * 0.62, -r * 0.34);
      ctx.lineWidth = 4;
      ctx.stroke();
      break;
    }
    case 'cloth': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.68);
      ctx.lineTo(r * 0.62, 0);
      ctx.lineTo(0, r * 0.68);
      ctx.lineTo(-r * 0.62, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spice': {
      ctx.beginPath();
      ctx.arc(0, r * 0.1, r * 0.55, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.08);
      ctx.lineTo(0, -r * 0.55);
      ctx.lineTo(r * 0.45, r * 0.08);
      ctx.fill();
      break;
    }
    case 'pot': {
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-r * 0.26, -r * 0.52, r * 0.52, r * 0.28, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.52, r * 0.38, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'diya': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, r * 0.14);
      ctx.quadraticCurveTo(0, r * 0.72, r * 0.68, r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.64);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.18, 0, r * 0.06);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.18, 0, -r * 0.64);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function createShopBoardTexture(
  spec: ShopBoardSpec,
  seed: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rng = seededRandom(seed);

  ctx.fillStyle = spec.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle hand-painted brush sheen & sun-fade gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,245,215,0.12)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Painted double border with corner flourishes
  ctx.strokeStyle = spec.border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Decorative side motifs
  drawMotif(ctx, spec.motif, 92, h * 0.5, 42, spec.accent);
  drawMotif(ctx, spec.motif, w - 92, h * 0.5, 42, spec.accent);

  // Hindi Devanagari main title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px "Noto Sans Devanagari", "Noto Serif Devanagari", sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillText(spec.hindi, w / 2 + 3, 98 + 3);
  ctx.fillStyle = spec.textColor;
  ctx.fillText(spec.hindi, w / 2, 98);

  // Subline in Hindi
  ctx.font = 'bold 31px "Noto Sans Devanagari", sans-serif';
  ctx.fillStyle = spec.subColor;
  ctx.fillText(spec.subline, w / 2, 168);

  // Small English line underneath
  ctx.font = 'bold 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = spec.textColor;
  ctx.globalAlpha = 0.85;
  ctx.fillText(spec.english, w / 2, 212);
  ctx.globalAlpha = 1;

  // Authentic weathering speckles & paint wear
  for (let i = 0; i < 420; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const sz = 1 + rng() * 3.5;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,235,200,0.06)' : 'rgba(25,18,12,0.09)';
    ctx.fillRect(px, py, sz, sz);
  }
  // Faint rain streaks from top edge
  for (let i = 0; i < 18; i++) {
    const px = rng() * w;
    const len = 30 + rng() * 140;
    const sg = ctx.createLinearGradient(0, 0, 0, len);
    sg.addColorStop(0, 'rgba(30,22,14,0.16)');
    sg.addColorStop(1, 'rgba(30,22,14,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(px, 0, 2 + rng() * 5, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAwningTexture(
  c1: string,
  c2: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const stripes = 8;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * sw, 0, sw, h);
  }
  // Subtle canvas weave & fading
  const rng = seededRandom(c1.charCodeAt(1) * 997);
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = 'rgba(60,40,20,0.06)';
    ctx.fillRect(rng() * w, rng() * h, 4, 8);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(0,0,0,0.18)');
  grad.addColorStop(0.85, 'rgba(255,240,210,0.05)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createShutterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4e5b61';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 12) {
    ctx.fillStyle = '#364045';
    ctx.fillRect(0, y, w, 3);
    ctx.fillStyle = '#6c7b82';
    ctx.fillRect(0, y + 3, w, 4);
    ctx.fillStyle = '#4b575d';
    ctx.fillRect(0, y + 7, w, 5);
  }
  const rng = seededRandom(42);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rng() > 0.6 ? 'rgba(130,68,32,0.14)' : 'rgba(20,25,28,0.12)';
    ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 14, 3 + rng() * 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCorrugatedTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < w; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#4f4a45');
    g.addColorStop(0.35, '#8c8379');
    g.addColorStop(0.65, '#6b635b');
    g.addColorStop(1, '#3f3a36');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, h);
  }
  const rng = seededRandom(99);
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = 'rgba(140,68,28,0.18)';
    ctx.fillRect(rng() * w, rng() * h, 5 + rng() * 12, 8 + rng() * 20);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLeafCardTexture(
  palette: string[],
  flowers: boolean,
  seed: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const rng = seededRandom(seed);

  // Subtle branching twig lines inside card
  ctx.strokeStyle = 'rgba(62,46,30,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.92);
  ctx.quadraticCurveTo(size * 0.48, size * 0.55, size * 0.52, size * 0.14);
  ctx.stroke();

  // Dense spray of organic pointed leaves
  for (let i = 0; i < 72; i++) {
    const angle = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.55) * size * 0.39;
    const x = size * 0.5 + Math.cos(angle) * rad;
    const y = size * 0.5 + Math.sin(angle) * rad * 0.92;
    const len = 18 + rng() * 24;
    const wid = 8 + rng() * 11;
    const rot = Math.atan2(y - size * 0.5, x - size * 0.5) + (rng() - 0.5) * 0.8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.fill();
    ctx.restore();
  }

  if (flowers) {
    // Gulmohar vermilion-orange flame blossoms
    for (let i = 0; i < 36; i++) {
      const a = rng() * Math.PI * 2;
      const rad = Math.pow(rng(), 0.5) * size * 0.37;
      const x = size * 0.5 + Math.cos(a) * rad;
      const y = size * 0.5 + Math.sin(a) * rad * 0.9;
      ctx.fillStyle = rng() > 0.35 ? '#e84a1b' : '#ff7b24';
      ctx.beginPath();
      ctx.arc(x, y, 6 + rng() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18,12,8,0.68)');
  grad.addColorStop(0.5, 'rgba(18,12,8,0.34)');
  grad.addColorStop(1, 'rgba(18,12,8,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createPlateTexture(text: string, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 80;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2bf24';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 25px "Plus Jakarta Sans", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFareMeterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b1d21';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#9aa0a6';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  // Display window
  ctx.fillStyle = '#2d0c0c';
  ctx.fillRect(24, 34, w - 48, 56);
  ctx.fillStyle = '#ff6038';
  ctx.font = 'bold 36px monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹ 23.00', w - 38, 63);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FOR HIRE', 26, 20);
  ctx.fillText('MUMBAI METER', 26, 126);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSpeedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181818';
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * 0.78 + (i / 6) * Math.PI * 1.44;
    const tx = s / 2 + Math.cos(a) * s * 0.34;
    const ty = s / 2 + Math.sin(a) * s * 0.34;
    ctx.fillText(String(i * 10), tx, ty);
    ctx.strokeStyle = i >= 5 ? '#e04f3e' : '#f5f0e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s / 2 + Math.cos(a) * s * 0.42, s / 2 + Math.sin(a) * s * 0.42);
    ctx.lineTo(s / 2 + Math.cos(a) * s * 0.46, s / 2 + Math.sin(a) * s * 0.46);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8b94f';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('KM/H', s / 2, s * 0.73);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createArchBannerTexture(
  hindi: string,
  english: string,
  bg: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f5cb5c';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#fff0b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Corner marigold motifs
  drawMotif(ctx, 'flower', 80, h / 2, 34, '#ffae2b');
  drawMotif(ctx, 'flower', w - 80, h / 2, 34, '#ffae2b');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 76px "Noto Sans Devanagari", sans-serif';
  ctx.fillStyle = '#fff6dc';
  ctx.fillText(hindi, w / 2, 82);
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f7d274';
  ctx.fillText(english, w / 2, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createShopInteriorTexture(variant: number, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rng = seededRandom(4100 + variant * 137);

  // Deep cool-dark interior recess so shops show authentic architectural depth
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.24, 18, w * 0.5, h * 0.55, w * 0.58);
  bg.addColorStop(0, '#5a3b20');
  bg.addColorStop(0.38, '#2d1c10');
  bg.addColorStop(0.8, '#140c07');
  bg.addColorStop(1, '#0b0704');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Recessed interior back wall vertical teak paneling
  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 2;
  for (let px = 32; px < w; px += 36) {
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h - 42);
    ctx.stroke();
  }

  // Muted heritage shop palettes (no neon Lego rectangles!)
  const colors =
    variant === 0
      ? ['#5c2a1e', '#785021', '#264033', '#7a6850', '#613c24']
      : variant === 1
      ? ['#542230', '#24364a', '#7d5620', '#284539', '#6e5c47']
      : ['#6e5628', '#633c26', '#7d705c', '#52291c', '#3d3024'];

  for (let row = 0; row < 3; row++) {
    const sy = 64 + row * 48;
    // Wooden shelf lip + underside shadow
    ctx.fillStyle = '#26170c';
    ctx.fillRect(24, sy, w - 48, 7);
    ctx.fillStyle = 'rgba(255,205,135,0.12)';
    ctx.fillRect(24, sy, w - 48, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(24, sy + 7, w - 48, 8);

    // Subtle varied silhouettes: round brass jars, folded stacks, spice tins
    let x = 36;
    while (x < w - 50) {
      const col = colors[Math.floor(rng() * colors.length)];
      const kind = rng();
      if (kind < 0.35) {
        // Rounded brass/glass jar silhouette
        const jw = 12 + rng() * 10;
        const jh = 18 + rng() * 14;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(x, sy - jh, jw, jh, [5, 5, 2, 2]);
        ctx.fill();
        ctx.fillStyle = '#2e2217';
        ctx.fillRect(x + jw * 0.2, sy - jh - 3, jw * 0.6, 3);
        ctx.fillStyle = 'rgba(255,220,160,0.16)';
        ctx.fillRect(x + 2, sy - jh + 3, 2, jh - 6);
        x += jw + 5 + rng() * 9;
      } else {
        // Folded cloth/box stack with faint horizontal crease lines
        const sw = 22 + rng() * 20;
        const sh = 14 + rng() * 14;
        ctx.fillStyle = col;
        ctx.fillRect(x, sy - sh, sw, sh);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        for (let k = 4; k < sh; k += 5) {
          ctx.fillRect(x, sy - k, sw, 1);
        }
        ctx.fillStyle = 'rgba(255,210,145,0.11)';
        ctx.fillRect(x, sy - sh, sw, 2);
        x += sw + 6 + rng() * 11;
      }
    }
  }

  // Hanging brass pendant cord + subtle warm filament bulbs (2 pools)
  for (const lx of [w * 0.32, w * 0.68]) {
    ctx.strokeStyle = '#18110b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 24);
    ctx.stroke();

    const lamp = ctx.createRadialGradient(lx, 28, 2, lx, 28, 64);
    lamp.addColorStop(0, 'rgba(255,232,175,0.82)');
    lamp.addColorStop(0.22, 'rgba(255,176,84,0.28)');
    lamp.addColorStop(1, 'rgba(255,140,36,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(lx - 68, 0, 136, 98);
  }

  // Vertical glass display mullions & subtle diagonal reflection sheen
  ctx.fillStyle = '#1c120a';
  for (const mx of [0, 162, 342, w - 16]) {
    ctx.fillRect(mx, 0, 14, h);
  }
  const sheen = ctx.createLinearGradient(0, 0, w * 0.45, h);
  sheen.addColorStop(0, 'rgba(255,220,170,0.0)');
  sheen.addColorStop(0.45, 'rgba(255,225,180,0.04)');
  sheen.addColorStop(0.55, 'rgba(255,225,180,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Foreground dark timber counter & heavy upper awning drop shadow!
  const topShade = ctx.createLinearGradient(0, 0, 0, 68);
  topShade.addColorStop(0, 'rgba(0,0,0,0.72)');
  topShade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, w, 68);

  ctx.fillStyle = '#20140c';
  ctx.fillRect(0, h - 46, w, 46);
  ctx.fillStyle = '#4a311d';
  ctx.fillRect(0, h - 46, w, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSunShaftTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const gradX = ctx.createLinearGradient(0, 0, w, 0);
  gradX.addColorStop(0, 'rgba(255,208,122,0)');
  gradX.addColorStop(0.35, 'rgba(255,208,122,0.22)');
  gradX.addColorStop(0.5, 'rgba(255,220,145,0.34)');
  gradX.addColorStop(0.65, 'rgba(255,208,122,0.22)');
  gradX.addColorStop(1, 'rgba(255,208,122,0)');
  ctx.fillStyle = gradX;
  ctx.fillRect(0, 0, w, h);

  // Multiply soft vertical fade so top & bottom edges completely vanish!
  ctx.globalCompositeOperation = 'destination-in';
  const gradY = ctx.createLinearGradient(0, 0, 0, h);
  gradY.addColorStop(0, 'rgba(255,255,255,0)');
  gradY.addColorStop(0.28, 'rgba(255,255,255,1)');
  gradY.addColorStop(0.72, 'rgba(255,255,255,0.7)');
  gradY.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradY;
  ctx.fillRect(0, 0, w, h);

  return new THREE.CanvasTexture(c);
}

function createDustMoteTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,235,180,1)');
  g.addColorStop(0.35, 'rgba(255,205,120,0.45)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

export function createTextureLibrary(renderer: THREE.WebGLRenderer): TextureLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const asphalt = createEmbeddedTexture(asphaltDataUri, 2.2, 130, maxAniso, true);
  const pavement = createEmbeddedTexture(pavementDataUri, 1.4, 95, maxAniso, true);
  const plasterBroken = createEmbeddedTexture(plasterBrokenDataUri, 1.5, 1.5, maxAniso, true);
  const plasterPainted = createEmbeddedTexture(plasterPaintedDataUri, 1.2, 1.2, maxAniso, true);
  const woodPlanks = createEmbeddedTexture(woodPlanksDataUri, 2, 1, maxAniso, true);
  const bark = createEmbeddedTexture(barkDataUri, 2, 4, maxAniso, true);

  const shopBoards = INVENTED_SHOPS.map((spec, i) =>
    createShopBoardTexture(spec, 1000 + i * 73, maxAniso)
  );

  const awnings = [
    createAwningTexture('#d95b26', '#f4e6cc', maxAniso),
    createAwningTexture('#1d6644', '#f2e4c9', maxAniso),
    createAwningTexture('#254a78', '#f0e7d8', maxAniso),
    createAwningTexture('#8c242e', '#f2c85b', maxAniso),
    createAwningTexture('#c9931f', '#fbf0d9', maxAniso),
  ];

  const shutter = createShutterTexture(maxAniso);
  const corrugated = createCorrugatedTexture(maxAniso);
  const leafGreen = createLeafCardTexture(
    ['#2f5920', '#3d6e26', '#4c7f2d', '#628d32', '#264819'],
    false,
    303,
    maxAniso
  );
  const leafGulmohar = createLeafCardTexture(
    ['#395e22', '#4c7328', '#68822b', '#2e4c1b'],
    true,
    707,
    maxAniso
  );
  const contactShadow = createContactShadowTexture();
  const plateFront = createPlateTexture('MH 01 TA 4092', maxAniso);
  const plateRear = createPlateTexture('MH 01 TA 4092', maxAniso);
  const fareMeter = createFareMeterTexture(maxAniso);
  const speedoDial = createSpeedoTexture(maxAniso);
  const roadBannerStart = createArchBannerTexture(
    'मुंबई बाज़ार मार्ग',
    'MUMBAI BAZAAR · 600 METRES',
    '#6e211b',
    maxAniso
  );
  const roadBannerFinish = createArchBannerTexture(
    'सूर्यास्त चौक',
    'SURYAST CHOWK · 600m FINISH',
    '#1c4738',
    maxAniso
  );
  const shopInterior = [
    createShopInteriorTexture(0, maxAniso),
    createShopInteriorTexture(1, maxAniso),
    createShopInteriorTexture(2, maxAniso),
  ];
  const sunShaft = createSunShaftTexture();
  const dustMote = createDustMoteTexture();

  const all: THREE.Texture[] = [
    asphalt,
    pavement,
    plasterBroken,
    plasterPainted,
    woodPlanks,
    bark,
    ...shopBoards,
    ...awnings,
    shutter,
    corrugated,
    leafGreen,
    leafGulmohar,
    contactShadow,
    plateFront,
    plateRear,
    fareMeter,
    speedoDial,
    roadBannerStart,
    roadBannerFinish,
    ...shopInterior,
    sunShaft,
    dustMote,
  ];

  return {
    asphalt,
    pavement,
    plasterBroken,
    plasterPainted,
    woodPlanks,
    bark,
    shopBoards,
    awnings,
    shutter,
    corrugated,
    leafGreen,
    leafGulmohar,
    contactShadow,
    plateFront,
    plateRear,
    fareMeter,
    speedoDial,
    roadBannerStart,
    roadBannerFinish,
    shopInterior,
    sunShaft,
    dustMote,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
