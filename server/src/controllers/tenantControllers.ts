import { Request, Response, NextFunction } from "express";
import { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import * as tenantService from "../services/tenant.service";

/**
 * Retrieves a tenant by their Cognito ID
 * @param {Request} req - Express request object containing cognitoId in params
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next function for error handling
 * @throws {AppError} 404 when tenant is not found
 * @since 1.0.0
 */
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

/**
 * Creates a new tenant in the system
 * @param {Request} req - Express request object containing tenant data in body
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next function for error handling
 * @throws {AppError} 409 when email or other unique field is already in use
 * @since 1.0.0
 */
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

/**
 * Updates an existing tenant's information
 * @param {Request} req - Express request object containing cognitoId in params and update data in body
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next function for error handling
 * @throws {AppError} 404 when tenant is not found
 * @throws {AppError} 403 when user tries to update another user's profile
 * @throws {AppError} 409 when email or other unique field is already in use
 * @since 1.0.0
 */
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
