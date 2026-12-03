import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edit, Archive, Plus, Filter, ArrowRight } from "lucide-react";
import { managementApi } from "@/lib/management-api";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { PageHeading } from "@/components/academy/shared";

export function AdminQuestionsPage() {
  const { t } = useTranslation("common");
  const [page, setPage] = useState(1);
  // Initialize page to 1
  setPage(1);
  const [courseFilter, setCourseFilter] = useState("all");

  const questions = useQuery({
    queryKey: ["admin-questions", page, courseFilter],
    queryFn: () => managementApi.questions(page, "", "all"),
  });

  if (questions.isPending) {
    return (<div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map((_, i) => (<div key={i} className="panel animate-pulse h-80" />))}</div>);
  }
  if (questions.isError) {
    return (<div className="panel p-8 text-center"><h2 className="text-xl">{t("Question bank unavailable")}</h2><p className="muted">{questions.error.message}</p><Button variant="outline" onClick={() => void questions.refetch()}>{t("Retry")}</Button></div>);
  }

  const items = questions.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeading eyebrow={t("Question bank")} title={t("Bank soal")} description={t("Manage multiple-choice, true/false, and multi-answer questions for course quizzes.")}/>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Filter size={16} className="absolute left-3 top-3 text-muted-foreground"/>
          <select className="field pl-10" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
            <option value="all">{t("All courses")}</option>
            {items.map((c) => (<option key={c.id} value={c.id}>{c.title}</option>))}
          </select>
        </div>
        <Button><Plus size={16}/> {t("Add question")}</Button>
      </div>
      <div className="rounded-xl border border-codekita-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-codekita-surface/50">
            <tr>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Course")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Question")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Type")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary">{t("Points")}</th>
              <th className="p-4 font-semibold text-codekita-text-secondary text-right">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-codekita-border/50">
            {items.length === 0 && (<tr><td colSpan={5} className="p-8 text-center text-codekita-text-secondary">{t("No questions found")}</td></tr>)}
            {items.flatMap((course) =>
              (course.modules ?? []).flatMap((module) =>
                (module.lessons ?? []).map((lesson) => (
                  <tr key={`${course.id}-${module.id}-${lesson.id}`} className="hover:bg-codekita-surface/30">
                    <td className="p-4 text-codekita-text-secondary">{course.title}</td>
                    <td className="p-4">{lesson.title}</td>
                    <td className="p-4 text-codekita-text-secondary">Multiple choice</td>
                    <td className="p-4 text-codekita-text-secondary">1</td>
                    <td className="p-4 text-right">
                      <Button size="sm" variant="outline" asChild><ArrowRight size={14}/></Button>
                      <Button size="sm" variant="outline"><Edit size={14}/></Button>
                      <Button size="sm" variant="outline" disabled><Archive size={14}/></Button>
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