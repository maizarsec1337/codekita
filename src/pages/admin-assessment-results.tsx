import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { managementApi } from "@/lib/management-api";
import { Button } from "@/components/ui/button";
import { DataState, PageHeading } from "@/components/academy/shared";

export function AdminAssessmentResultsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const results = useQuery({ queryKey: ["admin-assessment-results", page, search], queryFn: () => managementApi.assessmentResults(page, search) });
  return <div className="space-y-6">
    <PageHeading eyebrow="Learning progress" title="Lesson assessment results" description="Results from the existing single-question lesson assessments. Multi-question quiz attempts are not yet supported here." />
    <label className="block text-sm">Search by student, lesson, or course<input className="field mt-2 max-w-lg" maxLength={100} value={search} onChange={event => { setPage(1); setSearch(event.target.value); }} /></label>
    {results.isPending ? <p role="status">Loading results…</p> : results.isError ? <DataState error title="Results unavailable" description={results.error.message} retry={() => void results.refetch()} /> : <>
      {results.data.items.length === 0 ? <p className="muted">No assessment results found.</p> : <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-left text-sm"><thead><tr><th className="p-3">Student</th><th className="p-3">Course</th><th className="p-3">Lesson</th><th className="p-3">Result</th><th className="p-3">Submitted</th></tr></thead><tbody>{results.data.items.map(item => <tr key={item.id} className="border-t border-border"><td className="p-3">{item.user.email}</td><td className="p-3">{item.quiz.lesson.module.course.title}</td><td className="p-3">{item.quiz.lesson.title}</td><td className="p-3">{item.passed ? "Passed" : "Not passed"}</td><td className="p-3">{new Date(item.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
      <div className="flex items-center gap-3"><Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</Button><span>Page {page} · {results.data.total} results</span><Button type="button" variant="outline" disabled={page * 25 >= results.data.total} onClick={() => setPage(value => value + 1)}>Next</Button></div>
    </>}
  </div>;
}