import fs from "fs";
import path from "path";

export type UserProfile = {
  tone: "motivational" | "sarcastic" | "chill" | "serious";
  goals: string[];
  progress: { text: string; ts: number }[];
  summary: string;
  message_count: number;
  last_summary_at_count: number;
  style_text?: string;
};

const dataDir = path.join(process.cwd(), "data");
const profilePath = path.join(dataDir, "profile.json");

const DEFAULT_PROFILE: UserProfile = {
  tone: "motivational",
  goals: [],
  progress: [],
  summary: "",
  message_count: 0,
  last_summary_at_count: 0,
  style_text: ""
};

export function ensureProfile(): UserProfile {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(profilePath)) {
    fs.writeFileSync(profilePath, JSON.stringify(DEFAULT_PROFILE, null, 2));
    return { ...DEFAULT_PROFILE };
  }
  try {
    const raw = fs.readFileSync(profilePath, "utf8");
    const obj = JSON.parse(raw);
    return { ...DEFAULT_PROFILE, ...obj } as UserProfile;
  } catch {
    fs.writeFileSync(profilePath, JSON.stringify(DEFAULT_PROFILE, null, 2));
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(p: UserProfile) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(profilePath, JSON.stringify(p, null, 2));
}
