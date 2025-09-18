/**
 * Shared types for the Alerting & Notification Platform
 */

// Enums
export type Severity = "info" | "warning" | "critical";
export type DeliveryType = "in_app" | "email" | "sms"; // future-proof

// Core entities
export interface Team {
  id: string;
  name: string;
}

export interface User {
  id: string;
  name: string;
  teamId: string | null;
}

export interface AlertVisibility {
  org?: boolean; // entire organization
  teamIds?: string[]; // targeted teams
  userIds?: string[]; // targeted users
}

export interface Alert {
  id: string;
  title: string;
  message: string;
  severity: Severity;
  deliveryTypes: DeliveryType[]; // for MVP include ["in_app"]
  visibility: AlertVisibility;
  startAt: string; // ISO timestamp
  expireAt?: string | null; // ISO timestamp
  remindersEnabled: boolean; // if false, no recurring reminders
  reminderEveryMs: number; // default 2 hours
  archived?: boolean;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface UserAlertPreference {
  userId: string;
  alertId: string;
  read: boolean; // read/unread state
  snoozedUntilDate: string | null; // YYYY-MM-DD (local day) when snoozed until
  lastDeliveredAt?: string | null; // ISO timestamp of last reminder delivery
}

export interface NotificationDelivery {
  id: string;
  userId: string;
  alertId: string;
  channel: DeliveryType;
  deliveredAt: string; // ISO timestamp
}

// Utility types
export interface Paginated<T> {
  items: T[];
  total: number;
}

// Admin API DTOs
export interface CreateAlertRequest {
  title: string;
  message: string;
  severity: Severity;
  deliveryTypes?: DeliveryType[]; // default ["in_app"]
  visibility: AlertVisibility;
  startAt: string; // ISO
  expireAt?: string | null; // ISO or null
  remindersEnabled?: boolean; // default true
  reminderEveryMs?: number; // default 2h
}

export interface UpdateAlertRequest extends Partial<CreateAlertRequest> {
  archived?: boolean;
}

export interface ListAlertsQuery {
  severity?: Severity;
  status?: "active" | "expired" | "archived";
}

export interface AdminAnalyticsResponse {
  totals: {
    alerts: number;
    deliveries: number;
    read: number;
  };
  snoozedCounts: { alertId: string; count: number }[];
  severityBreakdown: { severity: Severity; count: number }[];
  readVsUnread: { read: number; unread: number };
  deliveriesOverTime: { timeLabel: string; count: number }[];
}

// User API DTOs
export interface UserAlertsResponseItem {
  alert: Alert;
  preference: UserAlertPreference;
  nextReminderAt: string | null; // ISO timestamp for UI hints
}

export interface UserAlertsResponse {
  user: User;
  items: UserAlertsResponseItem[];
}

export interface SnoozeRequest {
  until: "today"; // MVP supports per-day snooze
}

// DEMO / example type retained
export interface DemoResponse {
  message: string;
}
