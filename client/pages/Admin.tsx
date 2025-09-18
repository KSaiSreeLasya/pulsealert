import SidebarLayout from "@/components/layout/SidebarLayout";
import { useEffect, useMemo, useState } from "react";
import { Alert, CreateAlertRequest, Severity } from "@shared/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Admin() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [audienceFilter, setAudienceFilter] = useState<string>("all");

  async function load() {
    const q = new URLSearchParams();
    if (severityFilter !== "all") q.set("severity", severityFilter);
    if (statusFilter !== "all") q.set("status", statusFilter as any);
    const res = await fetch(`/api/admin/alerts?${q.toString()}`);
    const data = await res.json();
    setAlerts(data.items);
  }

  useEffect(() => {
    load();
  }, [severityFilter, statusFilter]);

  const filtered = useMemo(() => {
    if (audienceFilter === "all") return alerts;
    return alerts.filter((a) => {
      if (audienceFilter === "org") return !!a.visibility.org;
      if (audienceFilter === "team")
        return (a.visibility.teamIds?.length ?? 0) > 0;
      if (audienceFilter === "user")
        return (a.visibility.userIds?.length ?? 0) > 0;
      return true;
    });
  }, [alerts, audienceFilter]);

  return (
    <SidebarLayout>
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Create Alert</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateAlertForm onCreated={load} />
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <div className="space-y-1">
                <Label>Severity</Label>
                <Select
                  value={severityFilter}
                  onValueChange={setSeverityFilter}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Audience</Label>
                <Select
                  value={audienceFilter}
                  onValueChange={setAudienceFilter}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="org">Organization</SelectItem>
                    <SelectItem value="team">Teams</SelectItem>
                    <SelectItem value="user">Users</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Audience</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Reminders</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.title}</TableCell>
                      <TableCell className="capitalize">{a.severity}</TableCell>
                      <TableCell>
                        {a.visibility.org
                          ? "Org"
                          : [
                              a.visibility.teamIds?.length
                                ? `Teams(${a.visibility.teamIds.length})`
                                : null,
                              a.visibility.userIds?.length
                                ? `Users(${a.visibility.userIds.length})`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                      </TableCell>
                      <TableCell>
                        {new Date(a.startAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {a.expireAt
                          ? new Date(a.expireAt).toLocaleString()
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {a.remindersEnabled
                          ? `${Math.round(a.reminderEveryMs / 3600000)}h`
                          : "Disabled"}
                      </TableCell>
                      <TableCell>
                        {isActive(a)
                          ? "Active"
                          : a.archived
                            ? "Archived"
                            : "Expired"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}

function toLocalInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function isActive(a: Alert) {
  const now = Date.now();
  return (
    now >= new Date(a.startAt).getTime() &&
    (a.expireAt ? now <= new Date(a.expireAt).getTime() : true) &&
    !a.archived
  );
}

function CreateAlertForm({
  onCreated,
}: {
  onCreated: () => Promise<void> | void;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<Severity>("info");
  const [org, setOrg] = useState(true);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [userIds, setUserIds] = useState<string[]>([]);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [startAt, setStartAt] = useState(() => toLocalInputValue(new Date()));
  const [expireAt, setExpireAt] = useState<string | null>(() =>
    toLocalInputValue(new Date(Date.now() + 24 * 3600 * 1000)),
  );

  function toggle(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function submit() {
    const payload: CreateAlertRequest = {
      title,
      message,
      severity,
      deliveryTypes: ["in_app"],
      visibility: {
        org,
        teamIds: org ? [] : teamIds,
        userIds: org ? [] : userIds,
      },
      startAt: new Date(startAt).toISOString(),
      expireAt: expireAt ? new Date(expireAt).toISOString() : null,
      remindersEnabled,
      reminderEveryMs: 2 * 60 * 60 * 1000,
    };
    await fetch("/api/admin/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setTitle("");
    setMessage("");
    setSeverity("info");
    setOrg(true);
    setTeamIds([]);
    setUserIds([]);
    await onCreated();
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Database maintenance"
        />
      </div>
      <div className="space-y-2">
        <Label>Message</Label>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Details about the alert"
        />
      </div>
      <div className="space-y-2">
        <Label>Severity</Label>
        <Select
          value={severity}
          onValueChange={(v) => setSeverity(v as Severity)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between">
        <Label>Org-wide</Label>
        <Switch checked={org} onCheckedChange={setOrg} />
      </div>
      {!org && (
        <div className="space-y-2">
          <Label>Audience</Label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "t-eng", name: "Engineering" },
              { id: "t-mkt", name: "Marketing" },
            ].map((t) => (
              <Button
                key={t.id}
                type="button"
                variant={teamIds.includes(t.id) ? "default" : "outline"}
                size="sm"
                onClick={() => toggle(teamIds, t.id, setTeamIds)}
              >
                {t.name}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "u-alex", name: "Alex Johnson" },
              { id: "u-sam", name: "Sam Lee" },
              { id: "u-maya", name: "Maya Patel" },
              { id: "u-guest", name: "Guest (No Team)" },
            ].map((u) => (
              <Button
                key={u.id}
                type="button"
                variant={userIds.includes(u.id) ? "default" : "outline"}
                size="sm"
                onClick={() => toggle(userIds, u.id, setUserIds)}
              >
                {u.name}
              </Button>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Start</Label>
          <Input
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Expiry</Label>
          <Input
            type="datetime-local"
            value={expireAt ?? ""}
            onChange={(e) => setExpireAt(e.target.value || null)}
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Label>Reminders enabled</Label>
        <Switch
          checked={remindersEnabled}
          onCheckedChange={setRemindersEnabled}
        />
      </div>
      <Button className="w-full" onClick={submit} disabled={!title || !message}>
        Create
      </Button>
    </div>
  );
}
