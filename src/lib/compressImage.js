const SAFE_UPLOAD_BYTES = 950 * 1024;
const MAX_EDGE = 2000;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function outputName(file, ext) {
  const base = String(file.name || 'image').replace(/\.[^.]+$/, '') || 'image';
  return `${base}.${ext}`;
}

function drawScaled(img, maxEdge) {
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function prepareUploadFile(file) {
  if (!file) return file;
  const name = String(file.name || '').toLowerCase();
  if (file.type === 'image/svg+xml' || name.endsWith('.svg')) return file;
  if (file.size <= SAFE_UPLOAD_BYTES) return file;
  if (!String(file.type || '').startsWith('image/') && !/\.(png|jpe?g|webp|gif)$/.test(name)) return file;

  const img = await loadImage(file);
  const attempts = [
    [MAX_EDGE, 'image/webp', 0.86, 'webp'],
    [MAX_EDGE, 'image/webp', 0.74, 'webp'],
    [MAX_EDGE, 'image/jpeg', 0.82, 'jpg'],
    [1600, 'image/webp', 0.72, 'webp'],
    [1200, 'image/jpeg', 0.68, 'jpg'],
    [1000, 'image/webp', 0.6, 'webp'],
  ];

  let smallest = null;
  for (const [maxEdge, type, quality, ext] of attempts) {
    const canvas = drawScaled(img, maxEdge);
    const blob = await canvasToBlob(canvas, type, quality);
    if (!blob) continue;
    if (!smallest || blob.size < smallest.blob.size) smallest = { blob, ext, type };
    if (blob.size <= SAFE_UPLOAD_BYTES) {
      return new File([blob], outputName(file, ext), { type });
    }
  }

  if (smallest) return new File([smallest.blob], outputName(file, smallest.ext), { type: smallest.type });
  return file;
}
