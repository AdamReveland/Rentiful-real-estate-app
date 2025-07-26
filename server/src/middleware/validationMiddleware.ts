// src/middleware/validationMiddleware.ts
import { Request, Response, NextFunction } from "express";
import { z, ZodError } from "zod";
import { AppError } from "./errorHandler";
import { idParamSchema } from "../validators/commonValidators";

export function validateData(schema: z.ZodObject<any, any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (Object.keys(req.body).length === 0) {
        res.status(400).json({
          success: false,
          error: "Request body cannot be empty",
        });
        return;
      }
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages = error.issues.map((issue: any) => ({
          message: `${issue.path.join(".")} is ${issue.message}`,
        }));
        res.status(400).json({
          success: false,
          error: "Invalid data",
          details: errorMessages,
        });
      } else {
        res
          .status(500)
          .json({ success: false, error: "Internal Server Error" });
      }
    }
  };
}

export const validateCognitoIdParam = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = idParamSchema.safeParse(req.params);
  if (!result.success) {
    return next(new AppError("Invalid tenant ID", 400));
  }
  req.params = result.data;
  next();
};
