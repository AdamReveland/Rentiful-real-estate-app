import { PrismaClient } from "@prisma/client";
import { CreateManagerData, UpdateManagerData } from "../types/manager.types";

const prisma = new PrismaClient();

export const findManagerById = (cognitoId: string) => {
  return prisma.manager.findUnique({ where: { cognitoId } });
};

export const updateManagerById = (
  cognitoId: string,
  data: UpdateManagerData
) => {
  return prisma.manager.update({
    where: { cognitoId },
    data,
  });
};

export const createManager = (data: CreateManagerData) => {
  return prisma.manager.create({ data });
};
