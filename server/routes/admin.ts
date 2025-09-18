import { RequestHandler } from "express";
import {
  AdminAnalyticsResponse,
  Alert,
  CreateAlertRequest,
  ListAlertsQuery,
  UpdateAlertRequest,
} from "@shared/api";
import { audienceUserIdsForAlert, db, isAlertActive } from "../store";
import { reminderEngine } from "../services/reminderEngine";

function isoNow() {
  return new Date().toISOString();
}

export const createAlert: RequestHandler = (req, res) => {
  const body = req.body as CreateAlertRequest;
  if (
    !body ||
    !body.title ||
    !body.message ||
    !body.severity ||
    !body.visibility ||
    !body.startAt
  ) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const alert: Alert = {
    id: `a-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: body.title,
    message: body.message,
    severity: body.severity,
    deliveryTypes:
      body.deliveryTypes && body.deliveryTypes.length > 0
        ? body.deliveryTypes
        : ["in_app"],
    visibility: body.visibility,
    startAt: body.startAt,
    expireAt: body.expireAt ?? null,
    remindersEnabled: body.remindersEnabled ?? true,
    reminderEveryMs: body.reminderEveryMs ?? 2 * 60 * 60 * 1000,
    archived: false,
    createdAt: isoNow(),
    updatedAt: isoNow(),
  };
  db.alerts.unshift(alert);
  res.status(201).json(alert);
};

export const updateAlert: RequestHandler = (req, res) => {
  const { id } = req.params;
  const body = req.body as UpdateAlertRequest;
  const idx = db.alerts.findIndex((a) => a.id === id);
  if (idx === -1) return res.status(404).json({ error: "Alert not found" });
  const prev = db.alerts[idx];
  const next = { ...prev, ...body, updatedAt: isoNow() } as Alert;
  db.alerts[idx] = next;
  res.json(next);
};

export const listAlerts: RequestHandler = (req, res) => {
  const q = req.query as any as ListAlertsQuery;
  let items = [...db.alerts];

  if (q.severity) items = items.filter((a) => a.severity === q.severity);
  if (q.status === "archived") items = items.filter((a) => a.archived);
  if (q.status === "active") items = items.filter((a) => isAlertActive(a));
  if (q.status === "expired")
    items = items.filter((a) => !isAlertActive(a) && !a.archived);

  res.json({ items, total: items.length });
};

export const analytics: RequestHandler = (_req, res) => {
  const totals = {
    alerts: db.alerts.length,
    deliveries: db.deliveries.length,
    read: Array.from(db.prefs.values()).filter((p) => p.read).length,
  };
  const snoozedCounts = db.alerts.map((a) => {
    const audience = audienceUserIdsForAlert(a);
    const today = (() => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d.toISOString().slice(0, 10);
    })();
    const count = audience.reduce((acc, uid) => {
      const pref = db.prefs.get(`${uid}:${a.id}`);
      return acc + (pref && pref.snoozedUntilDate === today ? 1 : 0);
    }, 0);
    return { alertId: a.id, count };
  });
  const severities: Record<string, number> = {
    info: 0,
    warning: 0,
    critical: 0,
  };
  for (const a of db.alerts) severities[a.severity]++;
  const severityBreakdown = [
    { severity: "info" as const, count: severities.info },
    { severity: "warning" as const, count: severities.warning },
    { severity: "critical" as const, count: severities.critical },
  ];

  const allPrefs = Array.from(db.prefs.values());
  const readVsUnread = {
    read: allPrefs.filter((p) => p.read).length,
    unread: allPrefs.filter((p) => !p.read).length,
  };

  const now = new Date();
  const buckets: { key: string; timeLabel: string; count: number }[] = [];
  for (let i = 23; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 13);
    const label = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    buckets.push({ key, timeLabel: label, count: 0 });
  }
  for (const nd of db.deliveries) {
    const k = nd.deliveredAt.slice(0, 13);
    const b = buckets.find((x) => x.key === k);
    if (b) b.count++;
  }
  const deliveriesOverTime = buckets.map(({ key, ...rest }) => rest);

  const response: AdminAnalyticsResponse & { deliveriesOverTime: any } = {
    totals,
    snoozedCounts,
    severityBreakdown,
    readVsUnread,
    deliveriesOverTime,
  } as any;
  res.json(response);
};

export const triggerReminders: RequestHandler = async (_req, res) => {
  await reminderEngine.tick();
  res.json({ ok: true, triggeredAt: new Date().toISOString() });
};
