"use client";
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ShieldCheck, Trophy, Clock, RotateCcw } from "lucide-react";
import { quizApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { DataState, PageHeading } from "@/components/academy/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Reveal } from "@/components/motion";

interface QuizQuestion {
  id: string;
  type: string;
  question: string;
  points: number;
  order: number;
  options: { id: string; text: string; order: number }[];
}

export function QuizTakePage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useTranslation("courses");

  const { data: quizData, isPending: quizPending, isError: quizError } = useQuery({
    queryKey: ["quiz-questions", quizId],
    queryFn: () => quizApi.questions(quizId!),
    enabled: !!quizId && !!user,
  });

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selectedOptionIds: string[]; answerText?: string }>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ score: number; maxScore: number; passed: boolean } | null>(null);

  const questions: QuizQuestion[] = quizData?.questions ?? [];
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const currentAnswer = answers[currentQuestion?.id ?? ""];

  const createAttempt = useMutation({
    mutationFn: () => quizApi.createAttempt(quizId!),
    onSuccess: (data) => {
      // Attempt created, ready to answer
    },
  });

  const submitQuiz = useMutation({
    mutationFn: () => quizApi.submitResponses(createAttempt.data?.attemptId ?? "", Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      selectedOptionIds: answer.selectedOptionIds,
      answerText: answer.answerText,
    }))),
    onSuccess: (data) => {
      setResult({ score: data.score, maxScore: data.maxScore, passed: data.passed });
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["learning"] });
    },
  });

  useEffect(() => {
    if (quizId && user && !createAttempt.data && !createAttempt.isPending && !submitted) {
      createAttempt.mutate();
    }
  }, [quizId, user, createAttempt.data, createAttempt.isPending, submitted]);

  const handleAnswerChange = (value: { selectedOptionIds: string[]; answerText?: string }) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    if (!currentAnswer || (currentAnswer.selectedOptionIds.length === 0 && !currentAnswer.answerText)) return;
    if (isLastQuestion) {
      if (createAttempt.data) {
        submitQuiz.mutate();
      }
    } else {
      setCurrentQuestionIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    setCurrentQuestionIndex((i) => Math.max(0, i - 1));
  };

  if (quizPending) {
    return <div className="h-96 animate-pulse rounded-2xl bg-card" role="status" aria-label="Loading quiz" />;
  }

  if (quizError) {
    return <DataState error title="Quiz tidak tersedia" description={quizError.message} retry={() => {}} />;
  }

  if (!questions.length) {
    return <DataState title="Quiz kosong" description="Tidak ada soal yang tersedia untuk kuis ini." />;
  }

  if (submitted && result) {
    return (
      <div className="page-container py-12">
        <PageHeading
          eyebrow={result.passed ? "Lulus" : "Belum lulus"}
          title={result.passed ? "Kuis selesai" : "Kuis selesai"}
          description={`Skor Anda: ${result.score} dari ${result.maxScore}`}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-xl">
          <div className="panel p-6 text-center">
            <ShieldCheck size={48} className={`mx-auto mb-4 ${result.passed ? "text-codekita-success" : "text-codekita-warning"}`} />
            <h3 className="text-xl font-semibold">{result.passed ? "Selamat!" : "Coba lagi"}</h3>
            <p className="text-muted-foreground">Skor: {result.score} / {result.maxScore}</p>
          </div>
          <div className="panel p-6 text-center">
            <Trophy size={48} className="mx-auto mb-4 text-codekita-purple" />
            <h3 className="text-xl font-semibold">{result.passed ? "Lulus" : "Belum lulus"}</h3>
            <p className="text-muted-foreground">{result.passed ? "Anda telah lulus kuis ini." : "Anda dapat mencoba lagi sesuai batas percobaan."}</p>
          </div>
        </div>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link to="/paths">
              <ArrowLeft size={14} /> Kembali ke katalog
            </Link>
          </Button>
          {result.passed && (
            <Button variant="outline" onClick={() => setSubmitted(false)}>
              <RotateCcw size={14} /> Ulangi kuis
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container py-8">
      <PageHeading
        eyebrow="Kuis"
        title={`Soal ${currentQuestionIndex + 1} dari ${questions.length}`}
        description={currentQuestion.question}
        action={
          <span className="text-xs font-mono text-muted-foreground">
            {currentQuestion.points} poin
          </span>
        }
      />

      <div className="max-w-2xl mx-auto">
        <form onSubmit={(e) => { e.preventDefault(); handleNext(); }} className="space-y-6">
          <div className="panel p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs text-muted-foreground">
                Soal {currentQuestionIndex + 1} dari {questions.length}
              </span>
              <span className="font-mono text-xs text-primary">
                {currentQuestion.points} poin
              </span>
            </div>
            <h3 className="text-lg font-semibold mb-4">{currentQuestion.question}</h3>
            <div className="space-y-3">
              {currentQuestion.options.map((option) => (
                <label key={option.id} className="block cursor-pointer">
                  <input
                    type={currentQuestion.type === "multiple-choice-multiple" ? "checkbox" : "radio"}
                    name={`answer-${currentQuestion.id}`}
                    value={option.id}
                    checked={currentAnswer?.selectedOptionIds.includes(option.id) ?? false}
                    onChange={(e) => {
                      const selected = e.target.checked
                        ? [...(currentAnswer?.selectedOptionIds ?? []), option.id]
                        : (currentAnswer?.selectedOptionIds ?? []).filter((id) => id !== option.id);
                      handleAnswerChange({ selectedOptionIds: selected });
                    }}
                    className="mr-2 h-4 w-4 accent-codekita-primary"
                  />
                  {option.text}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            {!isLastQuestion && (
              <Button type="button" variant="outline" onClick={handlePrev} disabled={currentQuestionIndex === 0}>
                <ArrowLeft size={14} /> Sebelumnya
              </Button>
            )}
            {isLastQuestion ? (
              <Button type="submit" disabled={submitQuiz.isPending}>
                {submitQuiz.isPending ? "Mengirim..." : "Selesaikan kuis"}
              </Button>
            ) : (
              <Button type="submit">
                Selanjutnya <ArrowLeft className="ml-2" rotate={180} size={14} />
              </Button>
            )}
          </div>
        </form>
      </div>

      <div className="mt-6 flex gap-2 justify-center">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft size={14} /> Batal
        </Button>
      </div>
    </div>
  );
}