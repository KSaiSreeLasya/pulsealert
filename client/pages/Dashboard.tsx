import SidebarLayout from "@/components/layout/SidebarLayout";
import { useEffect, useMemo, useState } from "react";
import {
  AdminAnalyticsResponse,
  Severity,
  User,
  UserAlertsResponse,
} from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";

function SeverityBadge({ s }: { s: Severity }) {
  const map = {
    info: "bg-sky-100 text-sky-700 border-sky-200",
    warning: "bg-amber-100 text-amber-700 border-amber-200",
    critical: "bg-rose-100 text-rose-700 border-rose-200",
  } as const;
  return <Badge className={`border ${map[s]}`}>{s.toUpperCase()}</Badge>;
}

export default function Dashboard() {
  const [currentUserId, setCurrentUserId] = useState("u-alex");
  const [users, setUsers] = useState<User[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(
    null,
  );
  const [userAlerts, setUserAlerts] = useState<UserAlertsResponse | null>(null);

  async function loadAll() {
    const [analyticsRes, usersRes, userRes] = await Promise.all([
      fetch("/api/admin/analytics").then((r) => r.json()),
      fetch("/api/admin/users").then((r) => r.json()),
      fetch(`/api/user/${currentUserId}/alerts`).then((r) => r.json()),
    ]);
    setAnalytics(analyticsRes);
    setUsers(usersRes.items);
    setUserAlerts(userRes);
  }

  useEffect(() => {
    loadAll();
  }, [currentUserId]);

  async function toggleRead(alertId: string, read: boolean) {
    const url = `/api/user/${currentUserId}/alerts/${alertId}/${read ? "read" : "unread"}`;
    await fetch(url, { method: "POST" });
    await loadAll();
  }

  async function snooze(alertId: string) {
    await fetch(`/api/user/${currentUserId}/alerts/${alertId}/snooze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ until: "today" }),
    });
    toast("Snoozed for today");
    await loadAll();
  }

  async function triggerReminders() {
    await fetch("/api/admin/trigger-reminders", { method: "POST" });
    await loadAll();
  }

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId],
  );

  const pieData = useMemo(() => {
    if (!analytics) return [] as any[];
    return [
      { name: "Read", value: analytics.readVsUnread.read },
      { name: "Unread", value: analytics.readVsUnread.unread },
    ];
  }, [analytics]);

  return (
    <SidebarLayout>
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            User Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage and review your alerts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label
            htmlFor="impersonate"
            className="text-sm text-muted-foreground"
          >
            User
          </Label>
          <Select value={currentUserId} onValueChange={setCurrentUserId}>
            <SelectTrigger className="w-44" id="impersonate">
              <SelectValue placeholder="Select user" />
            </SelectTrigger>
            <SelectContent>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={triggerReminders}>
            Trigger reminders
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mt-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Active Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {userAlerts?.items.length ? (
              userAlerts.items.map(({ alert, preference }) => (
                <div
                  key={alert.id}
                  className="border rounded-lg p-4 flex items-start justify-between"
                >
                  <div className="pr-4">
                    <div className="flex items-center gap-2">
                      <SeverityBadge s={alert.severity} />
                      <h3 className="font-semibold text-lg">{alert.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {alert.message}
                    </p>
                    <div className="mt-2 text-xs text-muted-foreground flex gap-3">
                      <span>
                        Starts: {new Date(alert.startAt).toLocaleString()}
                      </span>
                      {alert.expireAt && (
                        <span>
                          Expires: {new Date(alert.expireAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => snooze(alert.id)}
                      >
                        Snooze today
                      </Button>
                      {preference.read ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleRead(alert.id, false)}
                        >
                          Mark Unread
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => toggleRead(alert.id, true)}
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {preference.snoozedUntilDate
                        ? `Snoozed until ${preference.snoozedUntilDate}`
                        : preference.lastDeliveredAt
                          ? `Last reminder ${new Date(preference.lastDeliveredAt).toLocaleTimeString()}`
                          : "No reminders yet"}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No active alerts.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Analytics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Total Alerts</div>
              <div className="font-semibold">
                {analytics?.totals.alerts ?? 0}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Deliveries</div>
              <div className="font-semibold">
                {analytics?.totals.deliveries ?? 0}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Read</div>
              <div className="font-semibold">{analytics?.totals.read ?? 0}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Severity Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.severityBreakdown ?? []}>
                <XAxis dataKey="severity" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#6D28D9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Deliveries Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.deliveriesOverTime ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timeLabel" minTickGap={24} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#F43F5E"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Read vs Unread</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={80}
                  label
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? "#10B981" : "#EF4444"} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
