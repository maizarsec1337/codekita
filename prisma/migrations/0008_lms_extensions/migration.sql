-- Migration: 0008_lms_extensions
-- Additive LMS extensions: academy status, enriched quiz/question bank, attempt tracking.
-- Existing tables, data, and learning records are preserved.

-- Academy status (centralised control of ACTIVE / COMING_SOON per academy)
CREATE TABLE "public"."AcademyStatus" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "academy" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'COMING_SOON',
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedBy" UUID,
  CONSTRAINT "AcademyStatus_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AcademyStatus_academy_key" UNIQUE ("academy")
);

INSERT INTO "public"."AcademyStatus" ("academy", "status") VALUES
  ('cybersecurity', 'ACTIVE'),
  ('programming', 'COMING_SOON'),
  ('ai', 'COMING_SOON');

-- Lesson: draft/published flag and estimated reading time
ALTER TABLE "public"."Lesson" ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "public"."Lesson" ADD COLUMN "estimatedMinutes" INTEGER NOT NULL DEFAULT 15;

-- Quiz: enriched with metadata, publication, and versioning
ALTER TABLE "public"."Quiz" ADD COLUMN "title" TEXT NOT NULL DEFAULT '';
ALTER TABLE "public"."Quiz" ADD COLUMN "description" TEXT;
ALTER TABLE "public"."Quiz" ADD COLUMN "passingScore" INTEGER NOT NULL DEFAULT 70;
ALTER TABLE "public"."Quiz" ADD COLUMN "maxAttempts" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "public"."Quiz" ADD COLUMN "timeLimitMinutes" INTEGER;
ALTER TABLE "public"."Quiz" ADD COLUMN "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "public"."Quiz" ADD COLUMN "shuffleOptions" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "public"."Quiz" ADD COLUMN "showAnswers" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "public"."Quiz" ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "public"."Quiz" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

-- Question bank: one or more questions per quiz
CREATE TABLE "public"."Question" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "quizId" UUID NOT NULL,
  "type" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "points" INTEGER NOT NULL DEFAULT 1,
  "order" INTEGER NOT NULL,
  "explanation" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Question_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Question_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "public"."Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Question_quizId_order_idx" ON "public"."Question"("quizId", "order");

-- Answer options for questions
CREATE TABLE "public"."AnswerOption" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "questionId" UUID NOT NULL,
  "text" TEXT NOT NULL,
  "isCorrect" BOOLEAN NOT NULL DEFAULT false,
  "order" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnswerOption_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AnswerOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."Question"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AnswerOption_questionId_order_idx" ON "public"."AnswerOption"("questionId", "order");

-- Quiz attempts (one per user per quiz per attempt)
CREATE TABLE "public"."QuizAttempt" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "quizId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "attemptNumber" INTEGER NOT NULL,
  "score" INTEGER NOT NULL DEFAULT 0,
  "maxScore" INTEGER NOT NULL DEFAULT 0,
  "passed" BOOLEAN NOT NULL DEFAULT false,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "public"."Quiz"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "QuizAttempt_quizId_userId_idx" ON "public"."QuizAttempt"("quizId", "userId");
CREATE INDEX "QuizAttempt_userId_startedAt_idx" ON "public"."QuizAttempt"("userId", "startedAt");

-- Quiz responses (per question within an attempt)
CREATE TABLE "public"."QuizResponse" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "attemptId" UUID NOT NULL,
  "questionId" UUID NOT NULL,
  "selectedOptionIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "answerText" TEXT,
  "isCorrect" BOOLEAN NOT NULL DEFAULT false,
  "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "QuizResponse_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "QuizResponse_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "public"."QuizAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuizResponse_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."Question"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "QuizResponse_attemptId_questionId_key" ON "public"."QuizResponse"("attemptId", "questionId");

-- User: quizAttempts relation is resolved via QuizAttempt.userId foreign key (no new column)

-- RLS on new tables
ALTER TABLE "public"."AcademyStatus" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Question" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."AnswerOption" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."QuizAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."QuizResponse" ENABLE ROW LEVEL SECURITY;

-- RLS policies: app role has full access; authorization enforced in application layer
CREATE POLICY "App role full access AcademyStatus" ON "public"."AcademyStatus"
  FOR ALL USING (current_user = current_user);

CREATE POLICY "App role full access Question" ON "public"."Question"
  FOR ALL USING (current_user = current_user);

CREATE POLICY "App role full access AnswerOption" ON "public"."AnswerOption"
  FOR ALL USING (current_user = current_user);

CREATE POLICY "App role full access QuizAttempt" ON "public"."QuizAttempt"
  FOR ALL USING (current_user = current_user);

CREATE POLICY "App role full access QuizResponse" ON "public"."QuizResponse"
  FOR ALL USING (current_user = current_user);