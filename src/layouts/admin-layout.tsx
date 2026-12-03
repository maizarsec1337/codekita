"use client";
import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, School, LogOut, ClipboardList } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

const adminItems = [
  { name: "admin:overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "admin:academy", href: "/admin/academy-status", icon: School },
  { name: "Assessment results", href: "/admin/assessment-results", icon: ClipboardList },
];

export function AdminLayout({ children }: { children?: React.ReactNode }) {
  const { t } = useTranslation(["navigation", "common", "admin"]);
  const { user, isLoading, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  if (isLoading) {
    return (
      <div role="status" className="m-10 h-64 animate-pulse rounded-2xl bg-card" aria-label={t("Checking session")} />
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  const hasAdminRole = user.roles.some((role) => ["ADMIN", "SUPER_ADMIN"].includes(role));
  if (!hasAdminRole) {
    return <Navigate to="/dashboard" replace />;
  }

  const displayUser = user;

  const nav = (
    <nav aria-label={t("Admin navigation")} className="space-y-1">
      {adminItems
        .map((item) => (
          <NavLink
            end
            key={item.href}
            onClick={() => setOpen(false)}
            to={item.href}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors",
                isActive
                  ? "bg-codekita-primary/10 font-medium text-codekita-primary border-r-2 border-codekita-primary"
                  : "text-codekita-text-secondary hover:bg-codekita-surface hover:text-codekita-text-primary",
              )
            }
          >
            <item.icon size={17} />
            {t(item.name)}
          </NavLink>
        ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-codekita-bg text-codekita-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-codekita-primary focus:p-3 focus:text-codekita-bg"
      >
        {t("skip")}
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-codekita-border bg-codekita-bg/95 backdrop-blur px-5 py-6 lg:flex text-codekita-text-primary">
        <div className="mb-8 flex items-center gap-2">
          <div className="h-8 w-8 rounded bg-lime-green flex items-center justify-center">
            <span className="text-navy-900 font-bold text-xs">CK</span>
          </div>
          <span className="font-bold text-xl tracking-tight">code<span className="text-lime-green">kita</span></span>
        </div>
        <p className="mb-6 px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-codekita-text-secondary">
          {t("Admin control center")}
        </p>
        <div className="min-h-0 flex-1 overflow-y-auto">{nav}</div>
        <div className="mt-6 rounded-xl border border-codekita-border/50 bg-codekita-surface/50 p-4">
          <p className="text-xs font-medium text-codekita-primary/80">{t("Signed in as")}</p>
          <p className="mt-1 text-xs text-codekita-text-primary">{displayUser.email}</p>
          <p className="mt-1 text-[10px] text-codekita-text-secondary">
            {displayUser.roles.join(", ")}
          </p>
        </div>
      </aside>
      <div className="min-w-0 lg:pl-[256px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-3 border-b border-codekita-border/50 bg-codekita-bg/80 px-5 backdrop-blur-sm text-codekita-text-primary">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen((o) => !o)}
              className="lg:hidden p-2 rounded-md text-codekita-text-secondary hover:bg-codekita-surface hover:text-codekita-text-primary"
              aria-label={t("Open navigation")}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="18" x2="20" y2="18" /></svg>
            </button>
            <Link to="/admin/dashboard" className="flex items-center gap-2">
              <div className="h-7 w-7 rounded bg-codekita-primary flex items-center justify-center">
                <span className="text-codekita-bg font-bold text-[10px]">CK</span>
              </div>
              <span className="font-bold text-sm tracking-tight">code<span className="text-codekita-primary">kita</span> admin</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="text-xs text-codekita-text-secondary hover:text-codekita-primary underline">
              {t("View site")}
            </Link>
            {displayUser && (
              <Link to="/profile" className="flex h-8 w-8 items-center justify-center rounded-full border border-codekita-border/50 text-xs font-semibold bg-codekita-surface/50">
                {displayUser.email.slice(0, 2).toUpperCase()}
              </Link>
            )}
          </div>
        </header>
        {open && <div className="border-b border-codekita-border bg-codekita-bg px-5 py-4 lg:hidden">{nav}</div>}
        <main id="main-content" className="page-container py-8 lg:py-10 text-codekita-text-primary">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-codekita-text-secondary">
                {t(adminItems.find((item) => item.href === location.pathname)?.name ?? "Admin")}
              </p>
              <h1 className="text-2xl font-bold text-codekita-text-primary">
                {t(adminItems.find((item) => item.href === location.pathname)?.name ?? "Admin")}
              </h1>
            </div>
            <Button variant="outline" size="sm" onClick={() => { void logout().catch(() => setError(t("admin:signOutFailed"))); }}>
              <LogOut size={16} className="mr-2" />
              {t("Sign out")}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-codekita-warning/50 bg-codekita-warning/10 p-3 text-xs text-codekita-warning">
              {error}
            </p>
          )}
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}