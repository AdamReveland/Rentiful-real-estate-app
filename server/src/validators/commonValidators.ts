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
