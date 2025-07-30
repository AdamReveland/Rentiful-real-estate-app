import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import * as managerService from "../services/manager.service";

export const getManager = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId } = req.params;
  const manager = await managerService.findManagerById(cognitoId);
  if (!manager) throw new AppError("Manager not found", 404);
  res.json(manager);
};

export const createManager = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId, name, email, phoneNumber } = req.body;
  try {
    const manager = await managerService.createManager({
      cognitoId,
      name,
      email,
      phoneNumber,
    });
    res.status(201).json(manager);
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

export const updateManager = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { cognitoId } = req?.params;

  const manager = await managerService.findManagerById(cognitoId);
  if (!manager) {
    throw new AppError("Manager not found", 404);
  }

  // Authorization check: Ensuring the user can only update their own profile
  const currentUserCognitoId = req.user?.id;
  if (currentUserCognitoId !== cognitoId) {
    throw new AppError("Forbidden: You can only update your own profile.", 403);
  }

  try {
    const updatedManager = await managerService.updateManagerById(
      cognitoId,
      req.body
    );
    res.status(200).json(updatedManager);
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
