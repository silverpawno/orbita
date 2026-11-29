import { backend } from "./connections";
import { Problem } from "./http";

export async function rpc<Result>(name: string, args?: Record<string, unknown>): Promise<Result> {
  const { data, error } = await backend().rpc(name, args);
  if (error) {
    if (error.code === "42501" && ["forbidden", "account-blocked"].includes(error.message)) throw new Problem(error.message, 403);
    if (error.code === "23505") throw new Problem("conflict", 409);
    if (error.code === "22023") throw new Problem("invalid");
    if (error.message === "slow-down") throw new Problem("slow-down", 429);
    console.error("ORBITA database request", name, error.code);
    throw new Error("Database request failed");
  }
  return data as Result;
}
