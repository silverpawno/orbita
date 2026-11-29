import { PEOPLE, type LocalText } from "./content";
import { type Database, type Note, type Profile } from "./store";

export const SAMPLE_OWNERS: Record<string, number> = {
  loopnote: 3, kinetic: 0, "second-serve": 2, "pocket-lab": 1, "quiet-hours": 4,
  "shelf-club": 5, lineup: 2, fieldwork: 5, "transit-zine": 3,
};

export function directory(db: Database, local: (text: LocalText) => string) {
  return [
    ...db.accounts.map(profile => ({ ...profile, sample: false })),
    ...PEOPLE.map((person, index): Profile & { sample: true } => ({
      id: `demo:${index}`, telegram: person.telegram, name: local(person.name),
      role: person.role, intent: "team", city: local(person.city), skills: person.skills,
      bio: local(person.pitch), access: index === 1 ? "curator" : "member", sample: true,
    })),
  ];
}

export const dmKey = (a: string, b: string) => `dm/${[a, b].sort().join("/")}`;
export const teamKey = (project: string) => `team/${project}`;

const WELCOME: Record<string, LocalText> = {
  "demo:0": ["Привет! Если собираешь команду, расскажи, над чем хочешь поработать.", "Hey! If you’re building a team, tell me what you’d like to work on."],
  "demo:1": ["Привет! Если застрянешь на проверке идеи, напиши мне в этот чат.", "Hi! If you get stuck validating your idea, message me here."],
};

export const isWelcomeContact = (id: string) => Object.hasOwn(WELCOME, id);

export function welcomeNotes(user: Profile, contact: string, local: (text: LocalText) => string): Note[] {
  if (!isWelcomeContact(contact)) return [];
  return [{
    id: `welcome:${contact}`, author: contact, body: local(WELCOME[contact]),
    at: (user.joinedAt ?? Date.UTC(2026, 10, 27, 12)) - (contact === "demo:0" ? 0 : 60_000),
  }];
}

export const messageHref = (handle: string) => `/messages/?with=${encodeURIComponent(handle)}`;
export const teamHref = (project: string) => `/messages/?team=${encodeURIComponent(project)}`;
