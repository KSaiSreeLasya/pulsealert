import { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

export default function SidebarLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[240px_1fr] bg-gradient-to-br from-primary/5 via-background to-background">
      <aside className="border-r bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="h-16 flex items-center px-4 border-b">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-md bg-gradient-to-br from-violet-500 to-fuchsia-500" />
            <span className="font-extrabold tracking-tight text-lg">
              PulseAlert
            </span>
          </Link>
        </div>
        <nav className="p-3 space-y-1">
          <NavItem to="/dashboard" label="Dashboard" />
          <NavItem to="/admin" label="Admin" />
        </nav>
      </aside>
      <div className="min-h-screen flex flex-col">
        <main className="container py-6 flex-1 w-full">{children}</main>
        <footer className="border-t py-6 text-center text-xs text-muted-foreground">
          Built for PRD: Alerting & Notification Platform
        </footer>
      </div>
    </div>
  );
}

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "block rounded-md px-3 py-2 text-sm hover:bg-muted",
          isActive ? "bg-muted text-foreground" : "text-muted-foreground",
        )
      }
      end
    >
      {label}
    </NavLink>
  );
}
