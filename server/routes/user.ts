import { RequestHandler } from "express";
import {
  SnoozeRequest,
  UserAlertsResponse,
  UserAlertsResponseItem,
} from "@shared/api";
import { audienceUserIdsForAlert, db, getPref, isAlertActive } from "../store";

function startOfTodayStr() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export const fetchUserAlerts: RequestHandler = (req, res) => {
  const { userId } = req.params as { userId: string };
  const user = db.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const alerts = db.alerts.filter(
    (a) => isAlertActive(a) && audienceUserIdsForAlert(a).includes(userId),
  );

  const items: UserAlertsResponseItem[] = alerts.map((a) => {
    const pref = getPref(userId, a.id);
    const nextReminderAt = pref.lastDeliveredAt
      ? new Date(
          new Date(pref.lastDeliveredAt).getTime() + a.reminderEveryMs,
        ).toISOString()
      : new Date().toISOString();
    return { alert: a, preference: pref, nextReminderAt };
  });

  const response: UserAlertsResponse = { user, items };
  res.json(response);
};

export const markRead: RequestHandler = (req, res) => {
  const { userId, alertId } = req.params as { userId: string; alertId: string };
  const pref = getPref(userId, alertId);
  pref.read = true;
  res.json(pref);
};

export const markUnread: RequestHandler = (req, res) => {
  const { userId, alertId } = req.params as { userId: string; alertId: string };
  const pref = getPref(userId, alertId);
  pref.read = false;
  res.json(pref);
};

export const snoozeToday: RequestHandler = (req, res) => {
  const { userId, alertId } = req.params as { userId: string; alertId: string };
  const _body = req.body as SnoozeRequest;
  const pref = getPref(userId, alertId);
  pref.snoozedUntilDate = startOfTodayStr();
  res.json(pref);
};
