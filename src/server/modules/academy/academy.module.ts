import { Module } from "@nestjs/common";
import { AcademyController } from "./academy.controller";
import { AcademyService } from "./academy.service";
import { ManagementController } from "./management.controller";
import { ManagementService } from "./management.service";
import { AcademyStatusController } from "./academy-status.controller";
import { AcademyStatusService } from "./academy-status.service";
@Module({
  controllers: [AcademyController, ManagementController, AcademyStatusController],
  providers: [AcademyService, ManagementService, AcademyStatusService],
  exports: [AcademyStatusService],
})
export class AcademyModule {}