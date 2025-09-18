import {
  Alert,
  DeliveryType,
  NotificationDelivery,
  Team,
  User,
  UserAlertPreference,
  Severity,
} from "@shared/api";

// In-memory store (for MVP; replaceable with a DB later)
export const db = {
  teams: [] as Team[],
  users: [] as User[],
  alerts: [] as Alert[],
  deliveries: [] as NotificationDelivery[],
  prefs: new Map<string, UserAlertPreference>(), // key: `${userId}:${alertId}`
};

function isoNow() {
  return new Date().toISOString();
}

function startOfTodayStr() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function seedOnce() {
  if (db.teams.length > 0) return;

  // Teams
  const eng: Team = { id: "t-eng", name: "Engineering" };
  const mkt: Team = { id: "t-mkt", name: "Marketing" };
  db.teams.push(eng, mkt);

  // Users
  db.users.push(
    { id: "u-alex", name: "Alex Johnson", teamId: eng.id },
    { id: "u-sam", name: "Sam Lee", teamId: eng.id },
    { id: "u-maya", name: "Maya Patel", teamId: mkt.id },
    { id: "u-guest", name: "Guest (No Team)", teamId: null },
  );

  // Example alerts
  const now = new Date();
  const startAt = new Date(now.getTime() - 30 * 60 * 1000).toISOString(); // started 30m ago
  const expireAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(); // expires in 24h
  const twoHours = 2 * 60 * 60 * 1000;

  const a1: Alert = {
    id: "a-system-outage",
    title: "API Latency Incident",
    message: "We are investigating increased latency on the public API.",
    severity: "warning",
    deliveryTypes: ["in_app"],
    visibility: { org: true },
    startAt,
    expireAt,
    remindersEnabled: true,
    reminderEveryMs: twoHours,
    archived: false,
    createdAt: isoNow(),
    updatedAt: isoNow(),
  };

  const a2: Alert = {
    id: "a-policy-update",
    title: "Security Policy Update",
    message: "All employees must enable MFA by Friday.",
    severity: "critical",
    deliveryTypes: ["in_app"],
    visibility: { teamIds: [eng.id] },
    startAt,
    expireAt,
    remindersEnabled: true,
    reminderEveryMs: twoHours,
    archived: false,
    createdAt: isoNow(),
    updatedAt: isoNow(),
  };

  db.alerts.push(a1, a2);

  // Initialize preferences for seeded alerts lazily on access

  // Seed one preference example: snooze today for Maya on a1
  const key = `u-maya:${a1.id}`;
  db.prefs.set(key, {
    userId: "u-maya",
    alertId: a1.id,
    read: false,
    snoozedUntilDate: startOfTodayStr(),
    lastDeliveredAt: null,
  });
}

seedOnce();

export function audienceUserIdsForAlert(alert: Alert): string[] {
  const set = new Set<string>();
  if (alert.visibility.org) {
    for (const u of db.users) set.add(u.id);
  }
  if (alert.visibility.teamIds) {
    for (const tId of alert.visibility.teamIds) {
      for (const u of db.users) if (u.teamId === tId) set.add(u.id);
    }
  }
  if (alert.visibility.userIds) {
    for (const uId of alert.visibility.userIds) set.add(uId);
  }
  return Array.from(set);
}

export function getPref(userId: string, alertId: string): UserAlertPreference {
  const key = `${userId}:${alertId}`;
  let p = db.prefs.get(key);
  if (!p) {
    p = {
      userId,
      alertId,
      read: false,
      snoozedUntilDate: null,
      lastDeliveredAt: null,
    };
    db.prefs.set(key, p);
  }
  return p;
}

export function isAlertActive(alert: Alert, at: Date = new Date()) {
  if (alert.archived) return false;
  const start = new Date(alert.startAt).getTime();
  const exp = alert.expireAt
    ? new Date(alert.expireAt).getTime()
    : Number.POSITIVE_INFINITY;
  const t = at.getTime();
  return t >= start && t <= exp;
}

export function snoozedToday(pref: UserAlertPreference) {
  if (!pref.snoozedUntilDate) return false;
  const today = new Date();
  const ymd = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    .toISOString()
    .slice(0, 10);
  return pref.snoozedUntilDate === ymd;
}

export function markDelivered(pref: UserAlertPreference) {
  pref.lastDeliveredAt = isoNow();
}

export function recordDelivery(
  userId: string,
  alertId: string,
  channel: DeliveryType,
) {
  const nd: NotificationDelivery = {
    id: `nd-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    userId,
    alertId,
    channel,
    deliveredAt: isoNow(),
  };
  db.deliveries.push(nd);
}
