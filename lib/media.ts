export const MAX_UPLOAD = 3 * 1024 * 1024;
export const checkSize = (file: File) => {
  if (file.size > MAX_UPLOAD) throw new Error("too-large");
  if (!file.size) throw new Error("empty-file");
};
export const isPhoto = (file: File) => file.type.startsWith("image/") ||
  (!file.type && /\.(png|jpe?g|webp|gif|avif|bmp|svg|ico|heic|heif|tiff?)$/i.test(file.name));

function decode(file: File) {
  const url = URL.createObjectURL(file);
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image-format")); };
    image.src = url;
  });
}

const encode = (canvas: HTMLCanvasElement, format: string, quality: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format, quality));

export async function optimizeImage(file: File, size: { width: number; height: number; budget: number }) {
  checkSize(file);
  const source = await decode(file);
  if (!source.naturalWidth || !source.naturalHeight) throw new Error("image-format");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("image-format");
  let scale = Math.min(1, size.width / source.naturalWidth, size.height / source.naturalHeight);
  for (let attempt = 0; attempt < 5; attempt++, scale *= .75) {
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    for (const quality of [.84, .66, .48]) {
      let blob = await encode(canvas, "image/webp", quality);
      if (blob?.type !== "image/webp") {
        context.save();
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.restore();
        blob = await encode(canvas, "image/jpeg", quality);
      }
      if (blob && blob.size <= size.budget) return blob;
    }
  }
  throw new Error("image-format");
}

export function dataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("read"));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(blob);
  });
}

export const PROFILE_IMAGES = {
  avatar: { width: 400, height: 400, budget: 36_000 },
  banner: { width: 1200, height: 1200, budget: 110_000 },
};

export const CHAT_IMAGE = { width: 1200, height: 1200, budget: 230_000 };

export function formatBytes(bytes: number, language: "ru" | "en") {
  if (bytes < 1024) return `${bytes} ${language === "ru" ? "Б" : "B"}`;
  const megabytes = bytes >= 1024 * 1024;
  const amount = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(bytes / (megabytes ? 1024 * 1024 : 1024));
  return `${amount} ${megabytes ? language === "ru" ? "МБ" : "MB" : language === "ru" ? "КБ" : "KB"}`;
}
