import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Archive, Plus, Search } from "lucide-react";
import { academyApi } from "@/lib/academy-api";
import { managementApi } from "@/lib/management-api";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { PageHeading } from "@/components/academy/shared";

export function AdminCoursesPage() {
  const { t } = useTranslation("common");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const paths = useQuery({
    queryKey: ["admin-courses", page, search, statusFilter],
    queryFn: () => academyApi.adminPathPage(page, search, statusFilter),
  });

  const client = useQueryClient();

  const archive = useMutation({
    mutationFn: (id: string) => managementApi.archivePath(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin-courses"] });
      await client.invalidateQueries({ queryKey: ["paths"] });
    },
  });

  if (paths.isPending) {
    return (<div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map((_, i) => (<div key={i} className="panel animate-pulse h-80" />))}</div>);
  }
  if (paths.isError) {
    return (<div className="panel p-8 text-center"><h2 className="text-xl">{t("Courses unavailable")}</h2><p className="muted">{paths.error.message}</p><Button variant="outline" onClick={() => void paths.refetch()}>{t("Retry")}</Button></div>);
  }

  const items = paths.data?.items ?? [];
  const total = paths.data?.total ?? 0;
  const totalPages = Math.ceil(total / 25);

  return (
    <div className="space-y-6">
      <PageHeading eyebrow={t("Courses")} title={t("Course management")} description={t("Create, edit, and publish courses. Archiving preserves learner records.")}/>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-3 text-muted-foreground"/>
          <input className="field pl-10" placeholder={t("Search courses")} value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }}/>
        </div>
        <select className="field" value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}>
          <option value="all">{t("All status")}</option>
          <option value="published">{t("Published")}</option>
          <option value="draft">{t("Draft")}</option>
        </select>
        <Button onClick={() => { }}><Plus size={16}/> {t("Create course")}</Button>
      </div>
      <div className="rounded-xl border border-codekita-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-codekita-surface/50">
            <tr>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Title")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Academy")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Status")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Modules")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Lessons")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-codekita-border/50">
            {items.length === 0 && (<tr><td colSpan={6} className="p-8 text-center text-codekita-text-secondary">{t("No courses found")}</td></tr>)}
            {items.map((course) => {
              const moduleCount = course.modules?.length ?? 0;
              const lessonCount = course.modules?.reduce((sum, m) => sum + (m.lessons?.length ?? 0), 0) ?? 0;
              const isPublished = course.isPublished ?? false;
              return (
                <tr key={course.id} className="hover:bg-codekita-surface/30">
                  <td className="p-4">{course.title}</td>
                  <td className="p-4 text-codekita-text-secondary">{course.academy}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-[10px] font-semibold border ${isPublished ? "bg-codekita-success/10 text-codekita-success border-codekita-success/30" : "bg-codekita-warning/10 text-codekita-warning border-codekita-warning/30"}`}>
                      {isPublished ? t("Published") : t("Draft")}
                    </span>
                  </td>
                  <td className="p-4 text-codekita-text-secondary">{moduleCount}</td>
                  <td className="p-4 text-codekita-text-secondary">{lessonCount}</td>
                  <td className="p-4 text-right">
                    <Button size="sm" variant="outline" asChild><ArrowRight size={14}/></Button>
                    <Button size="sm" variant="outline" onClick={() => { if (window.confirm(t("Archive this course?"))) archive.mutate(course.id); }} disabled={archive.isPending}>
                      {isPublished ? <Archive size={14}/> : t("Restore")}
                    </Button>
                  </td>
                </tr>
              );
            })}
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
    </div>
  );
}