import fs from "fs";
import path from "path";
import {
  Alert,
  NotificationDelivery,
  Team,
  User,
  UserAlertPreference,
} from "@shared/api";

const DATA_PATH = path.resolve("server/data.json");

export interface Snapshot {
  teams: Team[];
  users: User[];
  alerts: Alert[];
  deliveries: NotificationDelivery[];
  prefs: UserAlertPreference[];
}

export function loadSnapshot(): Snapshot | null {
  try {
    if (!fs.existsSync(DATA_PATH)) return null;
    const raw = fs.readFileSync(DATA_PATH, "utf-8");
    const json = JSON.parse(raw) as Snapshot;
    return json;
  } catch {
    return null;
  }
}

export function saveSnapshot(s: Snapshot) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(s, null, 2));
  } catch {
    // ignore write errors in dev
  }
}
