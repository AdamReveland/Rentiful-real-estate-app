import { z } from "zod";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../middleware/errorHandler";

export const idParamSchema = z.object({
  cognitoId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/,
      "Invalid Cognito ID format"
    ),
});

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
