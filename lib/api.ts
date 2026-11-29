import type { Command } from "./commands";
import type { Database, Note, Snapshot } from "./store";

export class ApiError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

export async function request<T>(url: string, payload?: object | FormData): Promise<T> {
  const json = payload && !(payload instanceof FormData);
  const response = await fetch(url, {
    method: payload ? "POST" : "GET",
    cache: "no-store",
    ...(payload ? { body: json ? JSON.stringify(payload) : payload as FormData } : {}),
    ...(json ? { headers: { "Content-Type": "application/json" } } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(typeof data.error === "string" ? data.error : "unavailable", response.status);
  return data as T;
}

export type CommandResult = { db: Database; id?: string };
export const sendCommand = (command: Command) => request<CommandResult>("/api/orbita/", command);
export type ThreadSummary = { key: string; last: Note; unread: number };
export type Page = { items: Note[]; before: string | null };
export const loadThreads = () => request<{ threads: ThreadSummary[] }>("/api/chat/");
export const loadMessages = (room: string, cursor?: { before: string } | { after: string }) =>
  request<Page>("/api/chat/?" + new URLSearchParams({ room, ...cursor }));
export const readMessages = (room: string, cursor: string) => request<{ ok: true }>("/api/chat/", { room, cursor });
export const sendMessage = (data: FormData) => request<{ item: Note }>("/api/chat/", data);
export const getPortfolio = (id: string) => request<{ snapshot: Snapshot }>(`/api/portfolio/?id=${encodeURIComponent(id)}`);
export const createPortfolio = (project: string, highlights: boolean) => request<{ id: string }>("/api/portfolio/", { project, highlights });
