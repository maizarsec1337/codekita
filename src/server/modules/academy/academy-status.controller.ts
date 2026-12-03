import { Body, Controller, Get, Param, Patch, Req, BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { AcademyStatusService } from "./academy-status.service";
import { Roles } from "../../common/decorators/roles.decorator";
import { Permissions } from "../../common/guards/permissions.guard";
import type { SessionPayload } from "@codekita/shared";

type UserRequest = { user: SessionPayload };
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestException(result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

const statusSchema = z.enum(["ACTIVE", "COMING_SOON"]);

@Controller("admin/academy-status")
export class AcademyStatusController {
  constructor(private readonly status: AcademyStatusService) {}

  @Roles("SUPER_ADMIN", "ADMIN") @Get()
  list() {
    return this.status.list();
  }

  @Roles("SUPER_ADMIN", "ADMIN") @Get(":academy")
  get(@Param("academy") academy: string) {
    return this.status.get(academy);
  }

  @Roles("SUPER_ADMIN") @Permissions("courses:write") @Patch(":academy")
  set(@Req() req: UserRequest, @Param("academy") academy: string, @Body() body: unknown) {
    const input = parse(z.object({ status: statusSchema }).strict(), body);
    return this.status.set(academy, input.status, req.user.userId);
  }
}