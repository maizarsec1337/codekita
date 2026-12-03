import { Controller, Get, Post, Param, Body, Req, BadRequestException } from "@nestjs/common";
import { QuizService } from "./quiz.service";
import { z } from "zod";
import type { SessionPayload } from "@codekita/shared";
import type { SubmitQuizInput } from "./quiz.service";

type UserRequest = { user: SessionPayload };
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestException(result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

const submitSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string(),
    selectedOptionIds: z.array(z.string()),
    answerText: z.string().optional(),
  })),
});

@Controller("quiz")
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  @Get(":quizId/questions")
  async questions(@Req() request: UserRequest, @Param("quizId") quizId: string) {
    return this.quiz.getQuizQuestions(quizId, request.user.userId);
  }

  @Post(":quizId/attempts")
  async createAttempt(@Req() request: UserRequest, @Param("quizId") quizId: string) {
    return this.quiz.createAttempt(quizId, request.user.userId);
  }

  @Post("attempts/:attemptId/responses")
  async submitResponses(
    @Req() request: UserRequest,
    @Param("attemptId") attemptId: string,
    @Body() body: unknown,
  ) {
    const input = parse(submitSchema, body) as SubmitQuizInput;
    return this.quiz.submitResponses(attemptId, request.user.userId, input);
  }

  @Get("attempts/:attemptId/result")
  async getResult(@Req() request: UserRequest, @Param("attemptId") attemptId: string) {
    return this.quiz.getAttemptResult(attemptId, request.user.userId);
  }

  @Get(":quizId/attempts")
  async listAttempts(@Req() request: UserRequest, @Param("quizId") quizId: string) {
    return this.quiz.getUserAttempts(quizId, request.user.userId);
  }
}
 
