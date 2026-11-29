import { z } from "zod";
import { ACCESS, POSITIONS } from "./store";
import { THEMES } from "./theme";
import { SEASON_STATUSES } from "./seasons";

const text = (max: number) => z.string().trim().min(1).max(max);
const maybe = (max: number) => z.string().trim().max(max).optional();
const id = z.string().min(1).max(90);
const roles = z.enum(["tech", "design", "business"]);
const position = z.enum(POSITIONS);
const decision = z.enum(["accepted", "declined"]);
const locale = z.enum(["ru", "en"]);
const localized = (max: number) => z.tuple([text(max), text(max)]).readonly();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const image = z.string().max(215_000).nullable().optional();

export const commandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("preferences"), language: locale.optional(), theme: z.enum(THEMES).optional() }),
  z.object({ type: z.literal("profile"), name: text(42), telegram: text(33), role: roles, intent: z.enum(["idea", "team"]),
    city: maybe(48), bio: maybe(300), skills: z.array(text(120)).max(5), avatar: image, banner: image }),
  z.object({ type: z.literal("createProject"), name: text(48), summary: text(180), details: maybe(1800), mvp: maybe(2048),
    needs: roles.nullable(), track: z.enum(["season", "open"]), seasonId: id }),
  z.object({ type: z.literal("editProject"), project: id, details: maybe(1800), mvp: maybe(2048) }),
  z.object({ type: z.literal("checklist"), project: id, week: z.number().int().min(0).max(3), index: z.number().int().min(0).max(8), checked: z.boolean() }),
  z.object({ type: z.literal("report"), project: id, week: z.number().int().min(0).max(3), summary: text(500), url: text(2048) }),
  z.object({ type: z.literal("recruit"), project: id, enabled: z.boolean() }),
  z.object({ type: z.literal("invite"), project: id, recipient: id, position }),
  z.object({ type: z.literal("decide"), application: id, state: decision, notice: id.optional() }),
  z.object({ type: z.literal("apply"), project: id, position, message: text(220) }),
  z.object({ type: z.literal("membership"), project: id, membership: id, action: z.union([position, z.literal("removed")]) }),
  z.object({ type: z.literal("vote"), project: id }),
  z.object({ type: z.literal("feedback"), project: id, message: text(600) }),
  z.object({ type: z.literal("read"), ids: z.array(id).max(2000) }),
  z.object({ type: z.literal("dismiss"), news: id }),
  z.object({ type: z.literal("publish"), title: localized(100), body: localized(4000), urgent: z.boolean(), image }),
  z.object({ type: z.literal("startSeason"), name: localized(48), theme: localized(95), description: localized(800) }),
  z.object({ type: z.literal("statusSeason"), id, status: z.enum(["closed", "completed"]) }),
  z.object({ type: z.literal("deleteSeason"), id }),
  z.object({ type: z.literal("editSeason"), id, name: localized(48), theme: localized(95), description: localized(800).optional(),
    status: z.union([z.enum(SEASON_STATUSES), z.literal("completed")]), start: date, finale: date, nextOpen: date.optional() }),
  z.object({ type: z.literal("moderate"), user: id, name: text(42), telegram: text(33), bio: z.string().trim().max(300), access: z.enum(ACCESS), blocked: z.boolean() }),
]);

export type Command = z.infer<typeof commandSchema>;
