import { z } from "zod";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../middleware/errorHandler";

/**
 * Validation schema for Cognito ID parameters in request URLs.
 * Ensures the Cognito ID follows the correct UUID format.
 * @type {z.ZodObject}
 * @since 1.0.0
 */
export const idParamSchema = z.object({
  cognitoId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/,
      "Invalid Cognito ID format"
    ),
});

/**
 * Express middleware to validate Cognito ID parameters in request URLs.
 * Validates the cognitoId parameter against the UUID format and passes
 * validation errors to the error handler.
 *
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next function
 * @throws {AppError} When Cognito ID format is invalid
 * @since 1.0.0
 *
 * @example
 * // Use as route middleware
 * router.get('/users/:cognitoId', validateIdParam, getUserHandler);
 */
export const validateIdParam = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = idParamSchema.safeParse(req.params);
  if (!result.success) {
    return next(new AppError("Invalid Cognito ID", 400));
  }
  req.params = result.data;
  next();
};
