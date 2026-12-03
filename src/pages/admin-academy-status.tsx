import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { academyApi } from "@/lib/academy-api";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { PageHeading } from "@/components/academy/shared";

export function AcademyStatusPage() {
  const { t } = useTranslation("common");
  const [status, setStatus] = useState<{ academy: string; status: string } | null>(null);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["admin-academy-status"],
    queryFn: () => academyApi.adminAcademyStatus(),
  });

  const update = useMutation({
    mutationFn: () => academyApi.setAcademyStatus(status!.academy, status!.status as "ACTIVE" | "COMING_SOON"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-academy-status"] });
      await queryClient.invalidateQueries({ queryKey: ["paths"] });
    },
  });

  if (query.isPending) {
    return (<div role="status" className="m-10 h-64 animate-pulse rounded-2xl bg-card" aria-label={t("Loading")} />);
  }
  if (query.isError) {
    return (<div className="panel p-8 text-center"><AlertCircle size={40} className="mx-auto mb-4 text-codekita-warning"/><h2 className="text-xl">{t("Status unavailable")}</h2><p className="muted">{query.error.message}</p><Button variant="outline" onClick={() => void query.refetch()}>{t("Retry")}</Button></div>);
  }

  const academies = [
    { id: "cybersecurity", name: t("Cybersecurity"), defaultStatus: "ACTIVE" },
    { id: "programming", name: t("Programming"), defaultStatus: "COMING_SOON" },
    { id: "ai", name: t("AI Engineering"), defaultStatus: "COMING_SOON" },
  ];

  return (
    <div className="space-y-8">
      <PageHeading eyebrow={t("Academy")} title={t("Academy status")} description={t("Control which academies are visible to learners. Coming Soon academies hide their published content from the public catalogue.")}/>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {academies.map((academy) => {
          const current = query.data?.find((item) => item.academy === academy.id);
          const currentStatus = status?.academy === academy.id ? status.status : (current?.status || "COMING_SOON");
          const isActive = currentStatus === "ACTIVE";
          return (
            <div key={academy.id} className="panel p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">{academy.id}</p>
                  <h3 className="text-base font-semibold">{academy.name}</h3>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${isActive ? "bg-codekita-success/10 text-codekita-success border-codekita-success/30" : "bg-codekita-warning/10 text-codekita-warning border-codekita-warning/30"}`}>
                  {isActive ? t("Active") : t("Coming Soon")}
                </span>
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs">
                  <input type="radio" name={`academy-${academy.id}`} value="ACTIVE" checked={isActive} onChange={() => setStatus({ academy: academy.id, status: "ACTIVE" })} className="accent-codekita-primary"/>{t("Active")}
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="radio" name={`academy-${academy.id}`} value="COMING_SOON" checked={!isActive} onChange={() => setStatus({ academy: academy.id, status: "COMING_SOON" })} className="accent-codekita-warning"/>{t("Coming Soon")}
                </label>
              </div>
              <Button
                className="w-full"
                variant={update.isPending ? "outline" : "default"}
                disabled={update.isPending || !status || status.academy !== academy.id}
                onClick={() => { if (status) update.mutate(); }}
              >
                {update.isPending ? t("Saving…") : t("Save status")}
              </Button>
            </div>
          );
        })}
      </div>
      {update.isError && (<p role="alert" className="rounded-lg border border-codekita-warning/50 bg-codekita-warning/10 p-3 text-xs text-codekita-warning">{update.error.message}</p>)}
      {update.isSuccess && (<p role="status" className="rounded-lg border border-codekita-success/50 bg-codekita-success/10 p-3 text-xs text-codekita-success">{t("Academy status updated")}</p>)}
    </div>
  );
}