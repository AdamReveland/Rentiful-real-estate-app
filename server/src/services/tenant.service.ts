import { PrismaClient } from "@prisma/client";
import { UpdateTenantData } from "../types/tenant.types";

const prisma = new PrismaClient();

export const findTenantById = (cognitoId: string) => {
  return prisma.tenant.findUnique({ where: { cognitoId } });
};

export const updateTenantById = (cognitoId: string, data: UpdateTenantData) => {
  return prisma.tenant.update({
    where: { cognitoId },
    data,
  });
};
