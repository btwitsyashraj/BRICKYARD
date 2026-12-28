import * as THREE from 'three';

export interface ProceduralTextureSet {
  studMap: THREE.CanvasTexture;
  studBump: THREE.CanvasTexture;
  lavaMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  spawnMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createBrickTextures(maxAnisotropy = 4): ProceduralTextureSet {
  // 1. Classic toy-brick stud color + bump maps (4x4 tileable studs)
  const studCanvas = document.createElement('canvas');
  studCanvas.width = 256;
  studCanvas.height = 256;
  const sCtx = studCanvas.getContext('2d')!;
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, 256, 256);

  // Subtle tile seams
  sCtx.strokeStyle = 'rgba(0,0,0,0.06)';
  sCtx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    sCtx.beginPath();
    sCtx.moveTo(p, 0);
    sCtx.lineTo(p, 256);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(0, p);
    sCtx.lineTo(256, p);
    sCtx.stroke();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = gx * 64 + 32;
      const cy = gy * 64 + 32;

      // Soft contact shadow under stud
      sCtx.fillStyle = 'rgba(0,0,0,0.14)';
      sCtx.beginPath();
      sCtx.arc(cx + 2, cy + 3, 18, 0, Math.PI * 2);
      sCtx.fill();

      // Stud outer bevel
      const grad = sCtx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 18);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.75, '#f1f5f9');
      grad.addColorStop(1, '#d1d5db');
      sCtx.fillStyle = grad;
      sCtx.beginPath();
      sCtx.arc(cx, cy, 17, 0, Math.PI * 2);
      sCtx.fill();

      // Bump height
      bCtx.fillStyle = '#d8d8d8';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 17, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#ffffff';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 13, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const studMap = new THREE.CanvasTexture(studCanvas);
  studMap.colorSpace = THREE.SRGBColorSpace;
  studMap.wrapS = THREE.RepeatWrapping;
  studMap.wrapT = THREE.RepeatWrapping;
  studMap.anisotropy = maxAnisotropy;

  const studBump = new THREE.CanvasTexture(bumpCanvas);
  studBump.wrapS = THREE.RepeatWrapping;
  studBump.wrapT = THREE.RepeatWrapping;
  studBump.anisotropy = maxAnisotropy;

  // 2. Stylized glowing lava cells texture
  const lavaCanvas = document.createElement('canvas');
  lavaCanvas.width = 256;
  lavaCanvas.height = 256;
  const lCtx = lavaCanvas.getContext('2d')!;
  lCtx.fillStyle = '#ea580c';
  lCtx.fillRect(0, 0, 256, 256);

  const cells = [
    [40, 48, 36, '#facc15'],
    [150, 42, 42, '#fb923c'],
    [220, 120, 32, '#fde047'],
    [90, 145, 48, '#f97316'],
    [48, 220, 30, '#facc15'],
    [180, 200, 44, '#fbbf24'],
  ] as const;

  for (const [x, y, r, col] of cells) {
    const g = lCtx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(0.7, '#ea580c');
    g.addColorStop(1, 'rgba(154, 52, 18, 0.25)');
    lCtx.fillStyle = g;
    lCtx.beginPath();
    lCtx.arc(x, y, r, 0, Math.PI * 2);
    lCtx.fill();
  }

  lCtx.strokeStyle = 'rgba(124, 45, 18, 0.45)';
  lCtx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    lCtx.beginPath();
    lCtx.moveTo(0, i * 48);
    lCtx.bezierCurveTo(85, i * 48 + 18, 170, i * 48 - 18, 256, i * 48);
    lCtx.stroke();
  }

  const lavaMap = new THREE.CanvasTexture(lavaCanvas);
  lavaMap.colorSpace = THREE.SRGBColorSpace;
  lavaMap.wrapS = THREE.RepeatWrapping;
  lavaMap.wrapT = THREE.RepeatWrapping;
  lavaMap.anisotropy = maxAnisotropy;

  // 3. Soft radial contact shadow decal
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  shGrad.addColorStop(0.6, 'rgba(15, 23, 42, 0.22)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowMap = new THREE.CanvasTexture(shCanvas);

  // 4. Spawn pad target decal
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 256;
  spCanvas.height = 256;
  const spCtx = spCanvas.getContext('2d')!;
  spCtx.fillStyle = '#10b981';
  spCtx.fillRect(0, 0, 256, 256);
  spCtx.strokeStyle = '#ffffff';
  spCtx.lineWidth = 14;
  spCtx.strokeRect(20, 20, 216, 216);
  spCtx.beginPath();
  spCtx.arc(128, 128, 66, 0, Math.PI * 2);
  spCtx.stroke();
  spCtx.fillStyle = '#ecfdf5';
  spCtx.beginPath();
  spCtx.moveTo(128, 72);
  spCtx.lineTo(170, 148);
  spCtx.lineTo(142, 148);
  spCtx.lineTo(142, 184);
  spCtx.lineTo(114, 184);
  spCtx.lineTo(114, 148);
  spCtx.lineTo(86, 148);
  spCtx.closePath();
  spCtx.fill();
  const spawnMap = new THREE.CanvasTexture(spCanvas);
  spawnMap.colorSpace = THREE.SRGBColorSpace;
  spawnMap.anisotropy = maxAnisotropy;

  return {
    studMap,
    studBump,
    lavaMap,
    shadowMap,
    spawnMap,
    dispose: () => {
      studMap.dispose();
      studBump.dispose();
      lavaMap.dispose();
      shadowMap.dispose();
      spawnMap.dispose();
    },
  };
}
