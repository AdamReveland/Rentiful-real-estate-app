import { Request, Response } from "express";
import { Prisma, PrismaClient } from "@prisma/client";
import { updateTenantSchema } from "../validators/tenant.validator";

const prisma = new PrismaClient();

export const getTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cognitoId } = req.params;
    const tenant = await prisma.tenant.findUnique({
      where: { cognitoId },
      include: {
        favorites: true,
      },
    });

    if (tenant) {
      res.json(tenant);
    } else {
      res.status(404).json({ message: "Tenant not found" });
    }
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving tenant: ${error.message}` });
  }
};

export const createTenant = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cognitoId, name, email, phoneNumber } = req.body;

    const tenant = await prisma.tenant.create({
      data: {
        cognitoId,
        name,
        email,
        phoneNumber,
      },
    });

    res.status(201).json(tenant);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error creating tenant: ${error.message}` });
  }
};

// TODO: Implement error handling middleware

export const updateTenant = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { cognitoId } = req.params;
  const validationResult = updateTenantSchema.safeParse(req.body);

  if (!validationResult.success) {
    res.status(400).json({
      error: "Invalid input",
      details: validationResult.error.format(),
    });
    return;
  }

  const { name, email, phoneNumber } = validationResult.data;

  const currentUserCognitoId = req.user?.id;
  if (currentUserCognitoId !== cognitoId) {
    res
      .status(403)
      .json({ error: "Forbidden: You can only update your own profile." });
    return;
  }
  const tenant = await prisma.tenant.findUnique({
    where: {
      cognitoId,
    },
  });

  if (!tenant) {
    res.status(404).json("tenant not found");
    return;
  }

  try {
    const updateTenant = await prisma.tenant.update({
      where: {
        cognitoId,
      },
      data: {
        name,
        email,
        phoneNumber,
      },
    });
    res.status(200).json(updateTenant);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // The .code property can be accessed in a type-safe manner
      if (error.code === "P2002") {
        // Unique constraint failed
        // e.g., 'email' or 'phoneNumber' is already taken
        const field = (error.meta?.target as string[])?.[0] || "field";
        res.status(409).json({ error: `This ${field} is already in use.` });
        return;
      }
    }

    console.error("Failed to update tenant:", error);
    res.status(500).json({ error: "An internal server error occurred." });
  }
};
