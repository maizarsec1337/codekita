import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

const VALID_STATUSES = ["ACTIVE", "COMING_SOON"] as const;
type AcademyStatusName = (typeof VALID_STATUSES)[number];

@Injectable()
export class AcademyStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.academyStatus.findMany({
      orderBy: { academy: "asc" },
      select: { id: true, academy: true, status: true, updatedAt: true, updatedBy: true },
    });
  }

  async get(academy: string) {
    const status = await this.prisma.academyStatus.findUnique({ where: { academy } });
    if (!status) throw new NotFoundException("Academy status not found");
    return status;
  }

  async set(academy: string, status: AcademyStatusName, updatedBy?: string) {
    if (!VALID_STATUSES.includes(status)) throw new BadRequestException("Invalid academy status");
    return this.prisma.academyStatus.upsert({
      where: { academy },
      create: { academy, status, updatedBy },
      update: { status, updatedAt: new Date(), updatedBy },
      select: { id: true, academy: true, status: true, updatedAt: true, updatedBy: true },
    });
  }

  async isActive(academy: string): Promise<boolean> {
    const status = await this.prisma.academyStatus.findUnique({ where: { academy }, select: { status: true } });
    return status?.status === "ACTIVE";
  }
}