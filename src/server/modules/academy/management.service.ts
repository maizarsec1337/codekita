import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { pathInputSchema, type CategoryInput, type ProfileInput, type SessionPayload, type UserUpdate } from "@codekita/shared";
import { PrismaService } from "../../database/prisma.service";

@Injectable()
export class ManagementService {
  constructor(private readonly prisma: PrismaService) {}
  categories(admin = false) {
    return this.prisma.category.findMany({ where: admin ? {} : { isActive: true }, orderBy: { name: "asc" } });
  }
  async writeCategory(input: CategoryInput, id?: string) {
    if (id && !await this.prisma.category.findUnique({ where: { id } })) throw new NotFoundException("Category not found");
    try {
      return id ? await this.prisma.category.update({ where: { id }, data: input }) : await this.prisma.category.create({ data: input });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Category slug already exists");
      throw error;
    }
  }
  async archiveCategory(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException("Category not found");
    return this.writeCategory({ name: category.name, slug: category.slug, description: category.description, isActive: false }, id);
  }
  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!user) throw new NotFoundException("User not found");
    return { userId, email: user.email, firstName: user.firstName ?? "", lastName: user.lastName ?? "", displayName: user.profile?.displayName ?? "", bio: user.profile?.bio ?? "" };
  }
  async saveProfile(userId: string, input: ProfileInput) {
    const { firstName, lastName, ...profile } = input;
    await this.prisma.user.update({ where: { id: userId }, data: { firstName, lastName, profile: { upsert: { create: profile, update: profile } } } });
    return this.profile(userId);
  }
  async history(userId: string, page: number) {
    const where: Prisma.LearningProgressWhereInput = { enrollment: { userId }, completed: true, completedAt: { not: null } };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.learningProgress.findMany({ where, skip: (page - 1) * 25, take: 25, orderBy: [{ completedAt: "desc" }, { id: "asc" }], select: { id: true, completedAt: true, lesson: { select: { title: true } }, enrollment: { select: { course: { select: { title: true } } } } } }),
      this.prisma.learningProgress.count({ where }),
    ]);
    return { items, total, page };
  }
  async users(page: number, search = "", status: "all" | "active" | "inactive" = "all") {
    const where: Prisma.UserWhereInput = { ...(search ? { OR: [{ email: { contains: search, mode: "insensitive" } }, { username: { contains: search, mode: "insensitive" } }] } : {}), ...(status === "all" ? {} : { isActive: status === "active" }) };
    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ where, skip: (page - 1) * 25, take: 25, orderBy: [{ createdAt: "desc" }, { id: "asc" }], select: { id: true, email: true, firstName: true, lastName: true, isActive: true, roles: { select: { role: { select: { name: true } } } } } }),
      this.prisma.user.count({ where }),
    ]);
    return { users: users.map(user => ({ ...user, roles: user.roles.map(item => item.role.name) })), total, page };
  }
  async updateUser(actor: SessionPayload, id: string, input: UserUpdate) {
    if (actor.userId === id) throw new BadRequestException("Self role changes and self deactivation are not allowed");
    return this.prisma.$transaction(async db => {
      const user = await db.user.findUnique({ where: { id }, include: { roles: { include: { role: true } } } });
      if (!user) throw new NotFoundException("User not found");
      if (user.roles.some(item => item.role.name === "SUPER_ADMIN")) throw new ForbiddenException("Super administrator accounts require operator provisioning");
      if (!actor.roles.includes("SUPER_ADMIN") && (input.roles.includes("ADMIN") || user.roles.some(item => item.role.name === "ADMIN"))) throw new ForbiddenException("Only a super administrator may manage administrators");
      const roles = await db.role.findMany({ where: { name: { in: input.roles } } });
      if (roles.length !== new Set(input.roles).size) throw new ConflictException("Required roles have not been provisioned");
      await db.user.update({ where: { id }, data: { isActive: input.isActive } });
      await db.userRole.deleteMany({ where: { userId: id } });
      await db.userRole.createMany({ data: roles.map(role => ({ userId: id, roleId: role.id })) });
      await db.session.deleteMany({ where: { userId: id } });
      return { id, isActive: input.isActive, roles: input.roles };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
  async statistics() {
    const [users, courses, enrollments, certificates, quizAttempts] = await this.prisma.$transaction([
      this.prisma.user.count(), this.prisma.course.count(), this.prisma.enrollment.count(), this.prisma.certificate.count(), this.prisma.quizResult.count(),
    ]);
    return { users, courses, enrollments, certificates, quizAttempts };
  }
  async certificates(page: number, search: string, status: "all" | "active" | "revoked") {
    const where: Prisma.CertificateWhereInput = { ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { enrollment: { user: { email: { contains: search, mode: "insensitive" } } } }] } : {}), ...(status === "all" ? {} : { revokedAt: status === "active" ? null : { not: null } }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.certificate.findMany({ where, skip: (page - 1) * 25, take: 25, orderBy: [{ issuedAt: "desc" }, { id: "asc" }], select: { id: true, title: true, issuedAt: true, revokedAt: true, enrollment: { select: { user: { select: { email: true } }, course: { select: { title: true } } } } } }),
      this.prisma.certificate.count({ where }),
    ]);
    return { items, total, page };
  }
  async setCertificateRevoked(id: string, revoked: boolean) {
    const result = await this.prisma.certificate.updateMany({ where: { id, revokedAt: revoked ? null : { not: null } }, data: { revokedAt: revoked ? new Date() : null } });
    if (!result.count && !await this.prisma.certificate.findUnique({ where: { id }, select: { id: true } })) throw new NotFoundException("Certificate not found");
    return { id, revoked };
  }
  async activity(page: number, search: string, status: "all" | "completed" | "started") {
    const where: Prisma.EnrollmentWhereInput = { ...(search ? { OR: [{ user: { email: { contains: search, mode: "insensitive" } } }, { course: { title: { contains: search, mode: "insensitive" } } }] } : {}), ...(status === "all" ? {} : { certificate: status === "completed" ? { isNot: null } : { is: null } }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.enrollment.findMany({ where, skip: (page - 1) * 25, take: 25, orderBy: [{ enrolledAt: "desc" }, { id: "asc" }], select: { id: true, enrolledAt: true, certificate: { select: { issuedAt: true, revokedAt: true } }, user: { select: { email: true } }, course: { select: { title: true, modules: { select: { _count: { select: { lessons: true } } } } } }, _count: { select: { progress: { where: { completed: true } } } } } }),
      this.prisma.enrollment.count({ where }),
    ]);
    return { items: items.map(item => ({ ...item, totalLessons: item.course.modules.reduce((total, module) => total + module._count.lessons, 0), completedLessons: item._count.progress })), total, page };
  }
  async assessmentResults(page: number, search: string) {
    const where: Prisma.QuizResultWhereInput = search ? { OR: [
      { user: { email: { contains: search, mode: "insensitive" } } },
      { quiz: { lesson: { title: { contains: search, mode: "insensitive" } } } },
      { quiz: { lesson: { module: { course: { title: { contains: search, mode: "insensitive" } } } } } },
    ] } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.quizResult.findMany({ where, skip: (page - 1) * 25, take: 25, orderBy: [{ createdAt: "desc" }, { id: "asc" }], select: { id: true, passed: true, createdAt: true, user: { select: { email: true } }, quiz: { select: { lesson: { select: { title: true, module: { select: { course: { select: { title: true } } } } } } } } } }),
      this.prisma.quizResult.count({ where }),
    ]);
    return { items, total, page };
  }
  async settings() {
    return await this.prisma.platformSetting.findUnique({ where: { id: "platform" }, select: { registrationEnabled: true } }) ?? { registrationEnabled: true };
  }
  async updateSettings(registrationEnabled: boolean) {
    return this.prisma.platformSetting.upsert({ where: { id: "platform" }, create: { id: "platform", registrationEnabled }, update: { registrationEnabled }, select: { registrationEnabled: true } });
  }
  async questions(page: number, search: string, status: "all" | "active" | "archived") {
    const where: Prisma.QuestionWhereInput = search
      ? {
          OR: [
            { question: { contains: search, mode: "insensitive" } },
            { options: { some: { text: { contains: search, mode: "insensitive" } } } },
          ],
        }
      : {};

    const statusWhere = status === "all"
      ? {}
      : status === "active"
        ? { options: { some: {} } }
        : { options: { none: {} } };

    const finalWhere = { ...where, ...statusWhere };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.question.findMany({ where: finalWhere, skip: (page - 1) * 25, take: 25, orderBy: { order: "asc" } }),
      this.prisma.question.count({ where: finalWhere }),
    ]);
    return { items, total, page };
  }
  async templates() {
    return (await this.prisma.curriculumTemplate.findMany({ orderBy: { slug: "asc" } })).map(item => pathInputSchema.parse(item.content));
  }
  async labs() {
    return { execution: { available: false, reason: "CodeKita Labs is coming soon." }, labs: [] };
  }
  async labDraft(userId: string, labId: string) {
    void userId; void labId;
    throw new NotFoundException("Lab not found");
  }
  async saveLabDraft(userId: string, labId: string, input: { code: string; language: string }) {
    await this.labDraft(userId, labId);
    return this.prisma.labDraft.upsert({ where: { userId_labId: { userId, labId } }, create: { userId, labId, ...input }, update: input });
  }
}