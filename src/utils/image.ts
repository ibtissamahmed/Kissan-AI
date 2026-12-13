import { UploadedPlantImage } from "../types";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("تصویر پڑھنے میں مسئلہ پیش آیا۔"));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("تصویر لوڈ نہیں ہو سکی۔"));
    img.src = src;
  });
}

function resizeImageToJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function processUploadedPlantFile(
  file: File
): Promise<UploadedPlantImage> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const normalizedDataUrl = resizeImageToJpeg(img, 1280, 0.86) || rawDataUrl;
  const thumbnailDataUrl = resizeImageToJpeg(img, 200, 0.7) || normalizedDataUrl;
  const [header, base64] = normalizedDataUrl.split(",");
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";

  return {
    dataUrl: normalizedDataUrl,
    base64,
    mimeType,
    thumbnailDataUrl,
  };
}

/**
 * Generates a realistic diseased plant leaf sample image (yellowing leaf curl + brown blight spots)
 * on an HTML5 Canvas so "نمونہ دیکھیں" runs a complete live diagnosis and TTS playback in one click.
 */
export async function createSampleDiseasedLeafImage(): Promise<UploadedPlantImage> {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 540;
  const ctx = canvas.getContext("2d")!;

  // Natural soil & daylight backdrop
  const bg = ctx.createLinearGradient(0, 0, 720, 540);
  bg.addColorStop(0, "#6E5A47");
  bg.addColorStop(1, "#4E3E2E");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 720, 540);

  // Subtle soil texture speckles
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.arc(
      (i * 73) % 720,
      (i * 137) % 540,
      (i % 4) + 1,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Stem
  ctx.strokeStyle = "#4A6B2F";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(150, 450);
  ctx.quadraticCurveTo(260, 360, 340, 290);
  ctx.stroke();

  // Main Tomato/Cotton-style Leaf with yellowing margins & slight curl
  ctx.save();
  ctx.translate(360, 270);
  ctx.rotate(-0.22);

  const leafGrad = ctx.createRadialGradient(-20, -10, 30, 0, 0, 210);
  leafGrad.addColorStop(0, "#4F7D2A");
  leafGrad.addColorStop(0.6, "#7A942E");
  leafGrad.addColorStop(0.88, "#C9B037");
  leafGrad.addColorStop(1, "#9B7B26");

  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(-190, 0);
  ctx.bezierCurveTo(-130, -145, 70, -155, 200, -10);
  ctx.bezierCurveTo(95, 130, -110, 145, -190, 0);
  ctx.closePath();
  ctx.fill();

  // Leaf veins
  ctx.strokeStyle = "#A9B84A";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-185, 0);
  ctx.quadraticCurveTo(10, -10, 190, -8);
  ctx.stroke();

  const veins = [
    [-110, -2, -55, -75],
    [-40, -5, 25, -88],
    [40, -7, 100, -72],
    [-105, 4, -45, 78],
    [-30, 2, 35, 86],
    [50, -3, 110, 62],
  ];
  ctx.lineWidth = 2.5;
  for (const [x1, y1, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 * 0.5, x2, y2);
    ctx.stroke();
  }

  // Necrotic fungal blight spots with yellow chlorotic halos
  const spots = [
    { x: -45, y: -35, r: 26 },
    { x: 35, y: 28, r: 30 },
    { x: 92, y: -22, r: 22 },
    { x: -102, y: 34, r: 19 },
    { x: 5, y: -62, r: 16 },
    { x: 132, y: 12, r: 18 },
  ];

  for (const spot of spots) {
    // Yellow halo
    const halo = ctx.createRadialGradient(
      spot.x,
      spot.y,
      spot.r * 0.35,
      spot.x,
      spot.y,
      spot.r * 1.45
    );
    halo.addColorStop(0, "rgba(225, 185, 40, 0.85)");
    halo.addColorStop(1, "rgba(225, 185, 40, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Dark brown necrotic lesion center
    ctx.fillStyle = "#4A2C18";
    ctx.beginPath();
    ctx.ellipse(
      spot.x,
      spot.y,
      spot.r * 0.78,
      spot.r * 0.62,
      0.4,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Inner concentric blight ring
    ctx.strokeStyle = "#6E4223";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  const img = await loadImageElement(dataUrl);
  const thumbnailDataUrl = resizeImageToJpeg(img, 200, 0.75) || dataUrl;
  const [, base64] = dataUrl.split(",");

  return {
    dataUrl,
    base64,
    mimeType: "image/jpeg",
    thumbnailDataUrl,
  };
}