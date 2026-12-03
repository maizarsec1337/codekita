import { PrismaClient } from "@prisma/client";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
for (const file of [".env.local", ".env"]) if (existsSync(file)) {
  for (const [key, value] of Object.entries(parseEnv(readFileSync(file, "utf8")))) process.env[key] ??= value;
}
const prisma = new PrismaClient();
try {
  for (const name of ["SUPER_ADMIN", "ADMIN", "INSTRUCTOR", "STUDENT"]) {
    await prisma.role.upsert({ where: { name }, update: {}, create: { name, description: `${name} role` } });
  }
  for (const name of ["courses:write", "categories:write", "users:write"]) {
    const permission = await prisma.permission.upsert({ where: { name }, create: { name }, update: {} });
    const roles = await prisma.role.findMany({ where: { name: { in: name === "courses:write" ? ["SUPER_ADMIN", "ADMIN", "INSTRUCTOR"] : ["SUPER_ADMIN", "ADMIN"] } } });
    for (const role of roles) await prisma.rolePermission.upsert({ where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } }, create: { roleId: role.id, permissionId: permission.id }, update: {} });
  }
  // Seed academy statuses with required initial configuration.
  // Rules: Cybersecurity is ACTIVE; Programming, AI Engineering, and Labs are COMING_SOON.
  // Inactive academies hide their published content from the public catalogue.
  await prisma.academyStatus.upsert({ where: { academy: "cybersecurity" }, create: { academy: "cybersecurity", status: "ACTIVE", updatedBy: "seed" } });
  await prisma.academyStatus.upsert({ where: { academy: "programming" }, create: { academy: "programming", status: "COMING_SOON", updatedBy: "seed" } });
  await prisma.academyStatus.upsert({ where: { academy: "ai" }, create: { academy: "ai", status: "COMING_SOON", updatedBy: "seed" } });
  await prisma.academyStatus.upsert({ where: { academy: "labs" }, create: { academy: "labs", status: "COMING_SOON", updatedBy: "seed" } });
  console.log("Roles, permissions, and academy statuses provisioned. No accounts, activity, or credentials were seeded.");
} catch {
  console.error("Provisioning failed. Check connectivity and applied migrations; credentials are not logged.");
  process.exitCode = 1;
} finally { await prisma.$disconnect(); }