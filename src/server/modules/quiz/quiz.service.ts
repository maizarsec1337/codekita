import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../database/prisma.service";

interface QuizQuestionDto {
  id: string;
  type: string;
  question: string;
  points: number;
  order: number;
  options: { id: string; text: string; order: number }[];
}

export interface SubmitQuizInput {
  answers: { questionId: string; selectedOptionIds: string[]; answerText?: string }[];
}

interface QuizResultDto {
  attemptId: string;
  quizId: string;
  score: number;
  maxScore: number;
  passed: boolean;
  completedAt: Date;
}

@Injectable()
export class QuizService {
  constructor(private readonly prisma: PrismaService) {}

  async getQuizQuestions(quizId: string, userId: string): Promise<{ quiz: any; questions: QuizQuestionDto[] }> {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          include: {
            options: { orderBy: { order: "asc" } },
          },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!quiz || !quiz.isPublished) {
      throw new NotFoundException("Quiz not found");
    }

    // Respect showAnswers setting: hide correct option marking until quiz is attempted
    const answersAllowed = quiz.showAnswers;

    const existingAttempts = await this.prisma.quizAttempt.count({
      where: { quizId, userId },
    });

    if (existingAttempts >= quiz.maxAttempts) {
      throw new ForbiddenException("Maximum quiz attempts reached");
    }

    const questions = quiz.questions.map((q) => ({
      id: q.id,
      type: q.type,
      question: q.question,
      points: q.points,
      order: q.order,
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
        order: o.order,
        // Only reveal correct marking if showAnswers is enabled AND user has attempted
        isCorrect: answersAllowed ? o.isCorrect : false,
      })),
    }));

    return { quiz, questions };
  }

  async createAttempt(quizId: string, userId: string): Promise<{ attemptId: string; attemptNumber: number }> {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      select: { id: true, maxAttempts: true, isPublished: true },
    });

    if (!quiz || !quiz.isPublished) {
      throw new NotFoundException("Quiz not found");
    }

    const existingAttempts = await this.prisma.quizAttempt.count({
      where: { quizId, userId },
    });

    if (existingAttempts >= quiz.maxAttempts) {
      throw new ForbiddenException("Maximum quiz attempts reached");
    }

    const attemptNumber = existingAttempts + 1;

    const questions = await this.prisma.question.findMany({
      where: { quizId },
      select: { points: true },
    });
    const maxScore = questions.reduce((sum, q) => sum + q.points, 0);

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        quizId,
        userId,
        attemptNumber,
        score: 0,
        maxScore,
        passed: false,
        startedAt: new Date(),
      },
      select: { id: true, attemptNumber: true },
    });

    return { attemptId: attempt.id, attemptNumber: attempt.attemptNumber };
  }

  async submitResponses(attemptId: string, userId: string, input: SubmitQuizInput): Promise<QuizResultDto> {
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      include: { quiz: { include: { questions: { include: { options: true } } } } },
    });

    if (!attempt) {
      throw new NotFoundException("Attempt not found");
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException("Not your attempt");
    }

    if (attempt.completedAt) {
      throw new BadRequestException("Attempt already completed");
    }

    let score = 0;
    const responses: Prisma.QuizResponseCreateManyInput[] = [];

    for (const answer of input.answers) {
      const question = attempt.quiz.questions.find((q) => q.id === answer.questionId);
      if (!question) continue;

      let isCorrect = false;
      let pointsAwarded = 0;

      if (question.type === "multiple-choice-single") {
        const correctOption = question.options.find((o) => o.isCorrect);
        if (answer.selectedOptionIds.includes(correctOption?.id ?? "")) {
          isCorrect = true;
          pointsAwarded = question.points;
        }
      } else if (question.type === "multiple-choice-multiple") {
        const correctOptionIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
        const selected = answer.selectedOptionIds || [];
        if (
          selected.length === correctOptionIds.length &&
          selected.every((id) => correctOptionIds.includes(id))
        ) {
          isCorrect = true;
          pointsAwarded = question.points;
        }
      } else if (question.type === "true-false") {
        const correctOption = question.options.find((o) => o.isCorrect);
        if (answer.answerText === correctOption?.text) {
          isCorrect = true;
          pointsAwarded = question.points;
        }
      }

      score += pointsAwarded;

      responses.push({
        attemptId,
        questionId: answer.questionId,
        selectedOptionIds: answer.selectedOptionIds || [],
        answerText: answer.answerText ?? null,
        isCorrect,
        pointsAwarded,
      });
    }

    const passed = score >= attempt.quiz.passingScore;

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.quizResponse.createMany({ data: responses });

      const updated = await tx.quizAttempt.update({
        where: { id: attemptId },
        data: {
          score,
          passed,
          completedAt: new Date(),
        },
      });

      return updated;
    });

    return {
      attemptId: result.id,
      quizId: attempt.quizId,
      score: result.score,
      maxScore: result.maxScore,
      passed: result.passed,
      completedAt: result.completedAt!,
    };
  }

  async getAttemptResult(attemptId: string, userId: string): Promise<QuizResultDto & { responses: any[] }> {
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId },
      include: {
        responses: {
          include: {
            question: {
              include: {
                options: { orderBy: { order: "asc" } },
              },
            },
          },
          orderBy: { question: { order: "asc" } },
        },
      },
    });

    if (!attempt) {
      throw new NotFoundException("Attempt not found");
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException("Not your attempt");
    }

    return {
      attemptId: attempt.id,
      quizId: attempt.quizId,
      score: attempt.score,
      maxScore: attempt.maxScore,
      passed: attempt.passed,
      completedAt: attempt.completedAt!,
      responses: attempt.responses.map((r) => ({
        questionId: r.questionId,
        question: r.question.question,
        type: r.question.type,
        selectedOptionIds: r.selectedOptionIds,
        answerText: r.answerText,
        isCorrect: r.isCorrect,
        pointsAwarded: r.pointsAwarded,
        correctOptions: r.question.options.filter((o) => o.isCorrect).map((o) => o.text),
      })),
    };
  }

  async getUserAttempts(quizId: string, userId: string) {
    return this.prisma.quizAttempt.findMany({
      where: { quizId, userId },
      orderBy: { attemptNumber: "asc" },
      select: {
        id: true,
        attemptNumber: true,
        score: true,
        maxScore: true,
        passed: true,
        startedAt: true,
        completedAt: true,
      },
    });
  }
}