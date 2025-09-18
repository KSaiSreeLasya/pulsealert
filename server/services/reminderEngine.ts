import { Alert } from "@shared/api";
import { ChannelRegistry } from "./channels";
import {
  audienceUserIdsForAlert,
  db,
  getPref,
  isAlertActive,
  markDelivered,
  snoozedToday,
} from "../store";

export class ReminderEngine {
  private running = false;
  private intervalId: any = null;

  start(pollMs = 60_000) {
    if (this.running) return;
    this.running = true;
    this.intervalId = setInterval(() => this.tick().catch(() => {}), pollMs);
  }

  stop() {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = null;
    this.running = false;
  }

  async tick(nowDate: Date = new Date()) {
    const now = nowDate.getTime();
    const activeAlerts = db.alerts.filter(
      (a) => isAlertActive(a, nowDate) && a.remindersEnabled,
    );

    for (const alert of activeAlerts) {
      const audience = audienceUserIdsForAlert(alert);
      for (const userId of audience) {
        const pref = getPref(userId, alert.id);
        if (snoozedToday(pref)) continue; // user snoozed today

        const last = pref.lastDeliveredAt
          ? new Date(pref.lastDeliveredAt).getTime()
          : 0;
        const due = last === 0 || now - last >= alert.reminderEveryMs;
        if (!due) continue;

        for (const type of alert.deliveryTypes) {
          const channel = ChannelRegistry[type];
          if (!channel) continue;
          await channel.send(userId, alert);
          markDelivered(pref);
        }
      }
    }
  }
}

export const reminderEngine = new ReminderEngine();
