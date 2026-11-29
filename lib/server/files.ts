import { storage } from "./connections";
import { Problem } from "./http";

export type Uploaded = { bucket: "avatars" | "news-images" | "chat-files"; path: string };

export function imageMime(bytes: Uint8Array) {
  const ascii = (start: number, length: number) => Buffer.from(bytes.slice(start, start + length)).toString("ascii");
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "image/webp";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  throw new Problem("image-format");
}

export async function uploadImage(data: string, owner: string, uploaded: Uploaded[], bucket: "avatars" | "news-images" = "avatars") {
  const match = /^data:image\/(?:webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
  if (!match) throw new Problem("image-format");
  const bytes = Buffer.from(match[1], "base64");
  const mime = imageMime(bytes);
  const object: Uploaded = { bucket, path: `${owner}/${crypto.randomUUID()}.${mime === "image/webp" ? "webp" : "jpg"}` };
  const client = storage().from(object.bucket);
  const result = await client.upload(object.path, bytes, { contentType: mime, cacheControl: "31536000", upsert: false });
  if (result.error) throw result.error;
  uploaded.push(object);
  return client.getPublicUrl(object.path).data.publicUrl;
}

export async function cleanFiles(files: Uploaded[]) {
  if (!files.length) return;
  const result = await Promise.allSettled(files.map(async file => {
    const response = await storage().from(file.bucket).remove([file.path]);
    if (response.error) throw response.error;
  }));
  if (result.some(item => item.status === "rejected")) console.error("ORBITA media cleanup failed");
}
