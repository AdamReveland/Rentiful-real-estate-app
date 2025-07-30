import { Request, Response, NextFunction } from "express";
import { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import * as tenantService from "../services/tenant.service";

export const getTenant = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId } = req?.params;
  const tenant = await tenantService.findTenantById(cognitoId);

  if (!tenant) throw new AppError("Tenant not found", 404);
  res.json(tenant);
};

export const createTenant = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId, name, email, phoneNumber } = req?.body;
  try {
    const tenant = await tenantService.createTenant({
      cognitoId,
      name,
      email,
      phoneNumber,
    });
    res.status(201).json(tenant);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        const field = (error.meta?.target as string[])?.[0] || "field";
        throw new AppError(`This ${field} is already in use.`, 409);
      }
    }
    next(error);
  }
};

export const updateTenant = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId } = req?.params;

  const tenant = tenantService.findTenantById(cognitoId);

  if (!tenant) {
    throw new AppError("tenant not found", 404);
  }

  // Authorization check: Ensuring the user can only update their own profile
  const currentUserCognitoId = req.user?.id;
  if (currentUserCognitoId !== cognitoId) {
    throw new AppError("Forbidden: You can only update your own profile.", 403);
  }

  try {
    const updatedTenant = await tenantService.updateTenantById(
      cognitoId,
      req.body
    );
    res.status(200).json(updatedTenant);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        const field = (error.meta?.target as string[])?.[0] || "field";
        throw new AppError(`This ${field} is already in use.`, 409);
      }
    }
    next(error); // Passing unhandled errors to the error handler
  }
};
