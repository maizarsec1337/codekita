import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit, Lock, ShieldCheck, Search, X, Save } from "lucide-react";
import { managementApi } from "@/lib/management-api";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { PageHeading } from "@/components/academy/shared";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import type { AdminUser, UserUpdate } from "@codekita/shared";

export function AdminUsersPage() {
  const { t } = useTranslation("common");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editRoles, setEditRoles] = useState<("ADMIN" | "INSTRUCTOR" | "STUDENT")[]>([]);
  const [editIsActive, setEditIsActive] = useState(true);
  const queryClient = useQueryClient();

  const users = useQuery({
    queryKey: ["admin-users", page, search, statusFilter],
    queryFn: () => managementApi.users(page, search, statusFilter),
  });

  const updateUser = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UserUpdate }) => managementApi.user(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  const handleSaveEdit = () => {
    if (editUserId) {
      updateUser.mutate({ id: editUserId, input: { isActive: editIsActive, roles: editRoles } });
    }
    setEditUserId(null);
  };

  if (users.isPending) {
    return (<div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map((_, i) => (<div key={i} className="panel animate-pulse h-80" />))}</div>);
  }
  if (users.isError) {
    return (<div className="panel p-8 text-center"><h2 className="text-xl">{t("Users unavailable")}</h2><p className="muted">{users.error.message}</p><Button variant="outline" onClick={() => void users.refetch()}>{t("Retry")}</Button></div>);
  }

  const items = users.data?.users ?? [];
  const total = users.data?.total ?? 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <PageHeading eyebrow={t("Users")} title={t("User management")} description={t("View users, manage roles, and control account access.")}/>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-3 text-muted-foreground"/>
          <input className="field pl-10" placeholder={t("Search users")} value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }}/>
        </div>
        <select className="field" value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}>
          <option value="all">{t("All status")}</option>
          <option value="active">{t("Active")}</option>
          <option value="inactive">{t("Inactive")}</option>
        </select>
      </div>
      <div className="rounded-xl border border-codekita-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-codekita-surface/50">
            <tr>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Email")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Roles")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Status")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-codekita-border/50">
            {items.length === 0 && (<tr><td colSpan={4} className="p-8 text-center text-codekita-text-secondary">{t("No users found")}</td></tr>)}
            {items.map((user: AdminUser) => (
              <tr key={user.id} className="hover:bg-codekita-surface/30">
                <td className="p-4">{user.email}</td>
                <td className="p-4 text-codekita-text-secondary">{user.roles.join(", ")}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-[10px] font-semibold border ${user.isActive ? "bg-codekita-success/10 text-codekita-success border-codekita-success/30" : "bg-codekita-warning/10 text-codekita-warning border-codekita-warning/30"}`}>
                    {user.isActive ? t("Active") : t("Inactive")}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <Button size="sm" variant="outline" onClick={() => { setEditUserId(user.id); setEditRoles(user.roles as ("ADMIN" | "INSTRUCTOR" | "STUDENT")[]); setEditIsActive(user.isActive); }}>
                    <Edit size={14}/>
                  </Button>
                  <Button size="sm" variant="outline" disabled={updateUser.isPending || editUserId !== null} onClick={() => {
                    setEditUserId(user.id);
                    setEditRoles([...user.roles] as ("ADMIN" | "INSTRUCTOR" | "STUDENT")[]);
                    setEditIsActive(!user.isActive);
                    handleSaveEdit();
                  }}>
                    {user.isActive ? <Lock size={14}/> : <ShieldCheck size={14}/>}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-codekita-text-secondary">
          <span>{t("Page")} {page} {t("of")} {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t("Previous")}</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>{t("Next")}</Button>
          </div>
        </div>
      )}
      <Dialog open={!!editUserId} onOpenChange={(open) => { if (!open) setEditUserId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editUserId ? t("Edit user") : t("User")}</DialogTitle>
            <DialogDescription>{t("Manage user roles and account status.")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">{t("Is active")}</label>
              <select className="field w-auto" value={editIsActive ? "true" : "false"} onChange={(e) => setEditIsActive(e.target.value === "true")}>
                <option value="true">{t("Active")}</option>
                <option value="false">{t("Inactive")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">{t("Roles")}</label>
              <div className="space-y-2">
                {["STUDENT", "INSTRUCTOR", "ADMIN"].map((role) => (
                  <label key={role} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editRoles.includes(role as ("ADMIN" | "INSTRUCTOR" | "STUDENT"))}
                      onChange={(e) => {
                        if (e.target.checked) setEditRoles([...editRoles, role as ("ADMIN" | "INSTRUCTOR" | "STUDENT")]);
                        else setEditRoles(editRoles.filter((r) => r !== role));
                      }}
                      className="accent-codekita-primary"
                    />
                    {role}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUserId(null)} disabled={updateUser.isPending}>
              <X size={14} /> {t("Cancel")}
            </Button>
            <Button onClick={handleSaveEdit} disabled={updateUser.isPending || !editUserId}>
              <Save size={14} /> {t("Save changes")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
