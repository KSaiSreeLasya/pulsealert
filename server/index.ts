import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  createAlert,
  updateAlert,
  listAlerts,
  analytics,
  triggerReminders,
} from "./routes/admin";
import {
  fetchUserAlerts,
  markRead,
  markUnread,
  snoozeToday,
} from "./routes/user";
import { reminderEngine } from "./services/reminderEngine";
import { db } from "./store";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health & demo
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });
  app.get("/api/demo", handleDemo);

  // Admin APIs
  app.post("/api/admin/alerts", createAlert);
  app.put("/api/admin/alerts/:id", updateAlert);
  app.get("/api/admin/alerts", listAlerts);
  app.get("/api/admin/analytics", analytics);
  app.get("/api/admin/users", (_req, res) => res.json({ items: db.users }));
  app.get("/api/admin/teams", (_req, res) => res.json({ items: db.teams }));
  app.post("/api/admin/trigger-reminders", triggerReminders);

  // User APIs
  app.get("/api/user/:userId/alerts", fetchUserAlerts);
  app.post("/api/user/:userId/alerts/:alertId/read", markRead);
  app.post("/api/user/:userId/alerts/:alertId/unread", markUnread);
  app.post("/api/user/:userId/alerts/:alertId/snooze", snoozeToday);

  // Start reminder engine (polling)
  reminderEngine.start(60_000); // check every minute

  return app;
}
