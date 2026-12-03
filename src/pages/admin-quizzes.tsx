import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edit, Play, ShieldCheck, ArrowRight } from "lucide-react";
import { academyApi } from "@/lib/academy-api";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { PageHeading } from "@/components/academy/shared";

export function AdminQuizzesPage() {
  const { t } = useTranslation("common");
  const [page] = useState(1);
  const [search, setSearch] = useState("");

  const paths = useQuery({
    queryKey: ["admin-quizzes", page, search],
    queryFn: () => academyApi.adminPathPage(page, search, "all"),
  });

  if (paths.isPending) {
    return (<div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map((_, i) => (<div key={i} className="panel animate-pulse h-80" />))}</div>);
  }
  if (paths.isError) {
    return (<div className="panel p-8 text-center"><h2 className="text-xl">{t("Quizzes unavailable")}</h2><p className="muted">{paths.error.message}</p><Button variant="outline" onClick={() => void paths.refetch()}>{t("Retry")}</Button></div>);
  }

  const items = paths.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeading eyebrow={t("Quizzes")} title={t("Quiz management")} description={t("Configure quiz settings: passing score, attempts, time limit, shuffle, and answer visibility.")}/>
      <div className="flex items-center justify-between gap-4">
        <div className="relative min-w-[200px] flex-1">
          <input className="field pl-10" placeholder={t("Search quizzes")} value={search} onChange={(e) => setSearch(e.target.value)}/>
        </div>
        <Button><Play size={16}/> {t("Create quiz")}</Button>
      </div>
      <div className="rounded-xl border border-codekita-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-codekita-surface/50">
            <tr>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Course")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Lesson")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Quiz title")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Status")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-codekita-border/50">
            {items.length === 0 && (<tr><td colSpan={5} className="p-8 text-center text-codekita-text-secondary">{t("No quizzes found")}</td></tr>)}
            {items.flatMap((course) =>
              (course.modules ?? []).flatMap((module) =>
                (module.lessons ?? []).map((lesson) => (
                  <tr key={lesson.id} className="hover:bg-codekita-surface/30">
                    <td className="p-4 text-codekita-text-secondary">{course.title}</td>
                    <td className="p-4">{lesson.title}</td>
                    <td className="p-4">{lesson.title} Quiz</td>
                    <td className="p-4">
                      <span className="px-2 py-1 rounded text-[10px] font-semibold border bg-codekita-warning/10 text-codekita-warning border-codekita-warning/30">{t("Draft")}</span>
                    </td>
                    <td className="p-4 text-right">
                      <Button size="sm" variant="outline" asChild><ArrowRight size={14}/></Button>
                      <Button size="sm" variant="outline"><Edit size={14}/></Button>
                      <Button size="sm" variant="outline"><ShieldCheck size={14}/></Button>
                    </td>
                  </tr>
                ))
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}