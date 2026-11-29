import type { Note } from "@/lib/store";
import { MAX_UPLOAD } from "@/lib/media";
import { storage } from "./connections";
import { Problem } from "./http";
import { cleanFiles, imageMime, type Uploaded } from "./files";
import { rpc } from "./rpc";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uuid = (value: string) => UUID.test(value);
export const cursorPattern = /^[1-9][0-9]{0,17}$/;
export type ThreadSummary = { key: string; last: Note; unread: number };
export type ChatPage = { items: Note[]; before: string | null };
type ChatFile = { path: string; name: string; kind: "photo" | "file" };

export const inbox = (actor: string) => rpc<ThreadSummary[]>("orbita_chat_inbox", { p_actor: actor });

export const history = (actor: string, room: string, before?: string, after?: string) =>
  rpc<ChatPage>("orbita_chat_history", { p_actor: actor, p_room: room, p_before: before ?? null, p_after: after ?? null });

export const readThrough = (actor: string, room: string, cursor: string) =>
  rpc("orbita_chat_read", { p_actor: actor, p_room: room, p_cursor: cursor });

export async function send(actor: string, room: string, id: string, message: string, file?: File, photo = false) {
  const args = { p_actor: actor, p_room: room };
  let uploaded: Uploaded | undefined;
  let attachment: Record<string, string | number> = {};
  if (file) {
    if (!file.size || file.size > MAX_UPLOAD) throw new Problem("too-large", 413);
    if (!await rpc<boolean>("orbita_can_chat", { ...args, p_send: true })) throw new Problem("forbidden", 403);
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = photo ? imageMime(bytes) : "application/octet-stream";
    const path = `${actor}/${crypto.randomUUID()}`;
    const name = file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(0, 180).trim() || "attachment";
    const client = storage().from("chat-files");
    const result = await client.upload(path, bytes, { contentType: mime, upsert: false });
    if (result.error) throw result.error;
    uploaded = { bucket: "chat-files", path };
    attachment = { p_path: path, p_url: client.getPublicUrl(path).data.publicUrl,
      p_name: name, p_kind: photo ? "photo" : "file", p_bytes: file.size };
  }
  try {
    const result = await rpc<{ item: Note; inserted: boolean }>("orbita_chat_send",
      { ...args, p_id: id, p_body: message, ...attachment });
    if (!result.inserted && uploaded) await cleanFiles([uploaded]);
    return result.item;
  } catch (error) {
    if (uploaded && error instanceof Problem) await cleanFiles([uploaded]);
    throw error;
  }
}

export async function attachmentURL(actor: string, id: string, download: boolean) {
  const file = await rpc<ChatFile | null>("orbita_chat_attachment", { p_actor: actor, p_id: id });
  if (!file) throw new Problem("not-found", 404);
  const options = download || file.kind === "file" ? { download: file.name } : undefined;
  const result = await storage().from("chat-files").createSignedUrl(file.path, 60, options);
  if (result.error) throw result.error;
  return result.data.signedUrl;
}
