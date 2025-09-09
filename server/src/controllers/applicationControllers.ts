import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import * as applicationService from "../services/application.service";

export const listApplications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId, userType } = req.query;

    let whereClause = applicationService.determineWhereClause(
      String(userId),
      String(userType)
    );

    const applications = await applicationService.findApplications(whereClause);

    const formattedApplications = await applicationService.formatApplications(
      applications
    );

    res.json(formattedApplications);
  } catch (error: any) {
    throw new Error(`Failed to list applications: ${error.message}`);
  }
};
