import * as THREE from 'three';

export interface ProceduralTextureSet {
  pathMap: THREE.CanvasTexture;
  pathBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  waterfallMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  moonBeamMap: THREE.CanvasTexture;
  particleGlowMap: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  skyGradientMap: THREE.CanvasTexture;
  moonMap: THREE.CanvasTexture;
  jungleGroundMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function createJunglePathPair(maxAniso: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 512;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, btx] = makeCanvas(size, size);
  const rand = seededRandom(101);

  // Rich damp jungle soil + ancient mossy flagstones
  ctx.fillStyle = '#25211a';
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#383838';
  btx.fillRect(0, 0, size, size);

  // Subtle earthy noise speckles
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const shade = Math.floor(24 + rand() * 34);
    ctx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 4})`;
    ctx.fillRect(x, y, r, r);
    const bv = Math.floor(40 + rand() * 45);
    btx.fillStyle = `rgb(${bv},${bv},${bv})`;
    btx.fillRect(x, y, r, r);
  }

  // Flagstone grid across 3 lanes with clear leading lane lines
  const rows = 8;
  const cols = 6;
  const cellW = size / cols;
  const cellH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.45);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6 - rand() * 4;
      const h = cellH - 6 - rand() * 4;
      const lum = Math.floor(64 + rand() * 28);
      const moss = rand() > 0.62;
      ctx.fillStyle = moss
        ? `rgb(${lum - 10}, ${lum + 6}, ${lum - 10})`
        : `rgb(${lum + 6}, ${lum + 2}, ${lum - 6})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      // Highlight bevel top edge for readability
      ctx.strokeStyle = `rgba(180, 198, 185, ${0.14 + rand() * 0.08})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const bv = Math.floor(155 + rand() * 65);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.beginPath();
      btx.roundRect(x, y, w, h, 8);
      btx.fill();
    }
  }

  // Subtle carved gold-moss lane dividers so the 3 lanes read instantly at high speed
  for (const laneEdge of [size / 3, (size * 2) / 3]) {
    ctx.fillStyle = 'rgba(20, 32, 26, 0.72)';
    ctx.fillRect(laneEdge - 5, 0, 10, size);
    ctx.fillStyle = 'rgba(130, 195, 165, 0.22)';
    ctx.fillRect(laneEdge - 1.5, 0, 3, size);
    btx.fillStyle = '#242424';
    btx.fillRect(laneEdge - 4, 0, 8, size);
  }

  // Outer mossy shoulder strips
  const leftGrad = ctx.createLinearGradient(0, 0, 56, 0);
  leftGrad.addColorStop(0, 'rgba(18, 46, 26, 0.92)');
  leftGrad.addColorStop(1, 'rgba(18, 46, 26, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 56, size);
  const rightGrad = ctx.createLinearGradient(size, 0, size - 56, 0);
  rightGrad.addColorStop(0, 'rgba(18, 46, 26, 0.92)');
  rightGrad.addColorStop(1, 'rgba(18, 46, 26, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(size - 56, 0, 56, size);

  return [
    configureTexture(new THREE.CanvasTexture(cCol), true, maxAniso, 1, 3),
    configureTexture(new THREE.CanvasTexture(cBump), false, maxAniso, 1, 3),
  ];
}

function createStonePair(maxAniso: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, btx] = makeCanvas(size, size);
  const rand = seededRandom(202);

  ctx.fillStyle = '#38403d';
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#404040';
  btx.fillRect(0, 0, size, size);

  // Masonry blocks
  for (let r = 0; r < 6; r++) {
    const h = size / 6;
    const off = (r % 2) * 28;
    for (let c = -1; c < 5; c++) {
      const w = 64;
      const x = c * w + off + 2;
      const y = r * h + 2;
      const g = Math.floor(68 + rand() * 34);
      ctx.fillStyle = `rgb(${g - 4}, ${g + 4}, ${g + 1})`;
      ctx.fillRect(x, y, w - 4, h - 4);
      const bv = Math.floor(140 + rand() * 85);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(x, y, w - 4, h - 4);
    }
  }

  // Moss patches & carved glyph lines
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 2 + rand() * 7;
    if (rand() < 0.35) {
      ctx.fillStyle = `rgba(38, 78, 46, ${0.18 + rand() * 0.25})`;
    } else {
      const v = Math.floor(40 + rand() * 50);
      ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    }
    ctx.fillRect(x, y, sz, sz);
  }

  return [
    configureTexture(new THREE.CanvasTexture(cCol), true, maxAniso, 1, 1),
    configureTexture(new THREE.CanvasTexture(cBump), false, maxAniso, 1, 1),
  ];
}

function createBarkPair(maxAniso: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, btx] = makeCanvas(size, size);
  const rand = seededRandom(303);

  ctx.fillStyle = '#261a12';
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#505050';
  btx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 7;
    const lum = Math.floor(28 + rand() * 34);
    ctx.fillStyle = `rgb(${lum + 14}, ${lum + 3}, ${lum - 5})`;
    ctx.fillRect(x, 0, w, size);

    const bv = Math.floor(70 + rand() * 140);
    btx.fillStyle = `rgb(${bv},${bv},${bv})`;
    btx.fillRect(x, 0, w, size);

    // Cracks
    ctx.fillStyle = 'rgba(12, 8, 5, 0.55)';
    ctx.fillRect(x + w * 0.5, rand() * size, 1.5, 22 + rand() * 60);
  }

  // Faint moss streaks on damp jungle bark
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = 'rgba(34, 72, 40, 0.35)';
    ctx.fillRect(x, y, 5 + rand() * 12, 16 + rand() * 44);
  }

  return [
    configureTexture(new THREE.CanvasTexture(cCol), true, maxAniso, 1, 2),
    configureTexture(new THREE.CanvasTexture(cBump), false, maxAniso, 1, 2),
  ];
}

function createWoodPair(maxAniso: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const size = 256;
  const [cCol, ctx] = makeCanvas(size, size);
  const [cBump, btx] = makeCanvas(size, size);
  const rand = seededRandom(404);

  ctx.fillStyle = '#4a311e';
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#707070';
  btx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const r = Math.floor(76 + rand() * 26);
    const g = Math.floor(49 + rand() * 18);
    const b = Math.floor(29 + rand() * 12);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x + 2, 0, pw - 4, size);

    ctx.fillStyle = '#1b1109';
    ctx.fillRect(x, 0, 3, size);
    btx.fillStyle = '#1a1a1a';
    btx.fillRect(x, 0, 3, size);

    // Grain lines
    for (let j = 0; j < 18; j++) {
      const gx = x + 3 + rand() * (pw - 6);
      ctx.fillStyle = `rgba(28, 17, 9, ${0.18 + rand() * 0.25})`;
      ctx.fillRect(gx, 0, 1.5, size);
      const bv = Math.floor(110 + rand() * 90);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(gx, 0, 1.5, size);
    }
  }

  return [
    configureTexture(new THREE.CanvasTexture(cCol), true, maxAniso, 1, 2),
    configureTexture(new THREE.CanvasTexture(cBump), false, maxAniso, 1, 2),
  ];
}

function createWaterfallTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRandom(505);

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#1e6e84');
  grad.addColorStop(0.25, '#4fc3de');
  grad.addColorStop(0.5, '#c6f6ff');
  grad.addColorStop(0.75, '#4fc3de');
  grad.addColorStop(1, '#1e6e84');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 24 + rand() * 90;
    const w = 1.5 + rand() * 6;
    ctx.fillStyle = `rgba(235, 252, 255, ${0.18 + rand() * 0.5})`;
    ctx.fillRect(x, y, w, h);
  }

  return configureTexture(new THREE.CanvasTexture(c), true, maxAniso, 1, 2);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createMoonBeamTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(195, 236, 255, 0.42)');
  g.addColorStop(0.45, 'rgba(145, 215, 240, 0.16)');
  g.addColorStop(1, 'rgba(120, 200, 230, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  // Soft horizontal fade
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, 128, 0);
  hg.addColorStop(0, 'rgba(0,0,0,0)');
  hg.addColorStop(0.5, 'rgba(0,0,0,1)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, 128, 256);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createParticleGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.32, 'rgba(255, 245, 210, 0.72)');
  g.addColorStop(0.7, 'rgba(180, 235, 220, 0.16)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createFoliageTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRandom(606);
  ctx.fillStyle = '#173623';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    const g = Math.floor(48 + rand() * 58);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.42)}, ${g}, ${Math.floor(g * 0.56)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 + rand() * 18, 5 + rand() * 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return configureTexture(new THREE.CanvasTexture(c), true, maxAniso, 1, 1);
}

function createSkyGradientTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#040a12');
  g.addColorStop(0.4, '#081822');
  g.addColorStop(0.7, '#0f2c36');
  g.addColorStop(1, '#091b22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createMoonTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRandom(707);

  const g = ctx.createRadialGradient(size * 0.44, size * 0.42, 12, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, '#f4fbff');
  g.addColorStop(0.68, '#cfe9f5');
  g.addColorStop(0.92, '#9dc5d8');
  g.addColorStop(1, '#7ea8bd');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.49, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    ctx.fillStyle = `rgba(98, 134, 152, ${0.12 + rand() * 0.18})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createJungleGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRandom(808);
  ctx.fillStyle = '#0e1d15';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 14;
    const pick = rand();
    if (pick < 0.55) {
      ctx.fillStyle = `rgba(22, ${42 + Math.floor(rand() * 28)}, 26, 0.55)`;
    } else if (pick < 0.85) {
      ctx.fillStyle = `rgba(${28 + Math.floor(rand() * 18)}, 26, 18, 0.45)`;
    } else {
      ctx.fillStyle = 'rgba(38, 76, 48, 0.4)';
    }
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.6, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(new THREE.CanvasTexture(c), true, maxAniso, 3, 3);
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const [pathMap, pathBump] = createJunglePathPair(maxAniso);
  const [stoneMap, stoneBump] = createStonePair(maxAniso);
  const [barkMap, barkBump] = createBarkPair(maxAniso);
  const [woodMap, woodBump] = createWoodPair(maxAniso);
  const waterfallMap = createWaterfallTexture(maxAniso);
  const contactShadowMap = createContactShadowTexture();
  const moonBeamMap = createMoonBeamTexture();
  const particleGlowMap = createParticleGlowTexture();
  const foliageMap = createFoliageTexture(maxAniso);
  const skyGradientMap = createSkyGradientTexture();
  const moonMap = createMoonTexture();
  const jungleGroundMap = createJungleGroundTexture(maxAniso);

  const all = [
    pathMap,
    pathBump,
    stoneMap,
    stoneBump,
    barkMap,
    barkBump,
    woodMap,
    woodBump,
    waterfallMap,
    contactShadowMap,
    moonBeamMap,
    particleGlowMap,
    foliageMap,
    skyGradientMap,
    moonMap,
    jungleGroundMap,
  ];

  return {
    pathMap,
    pathBump,
    stoneMap,
    stoneBump,
    barkMap,
    barkBump,
    woodMap,
    woodBump,
    waterfallMap,
    contactShadowMap,
    moonBeamMap,
    particleGlowMap,
    foliageMap,
    skyGradientMap,
    moonMap,
    jungleGroundMap,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
