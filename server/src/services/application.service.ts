import { PrismaClient } from "@prisma/client";
import { calculateNextPaymentDate } from "../utils/applications/applicationUtils";

const prisma = new PrismaClient();

export const determineWhereClause = (
  userId: string,
  userType: string
):
  | { tenantCognitoId?: string; property?: { managerCognitoId: string } }
  | undefined => {
  if (userId && userType) {
    if (userType === "tenant") {
      return { tenantCognitoId: String(userId) };
    } else if (userType === "manager") {
      return {
        property: {
          managerCognitoId: String(userId),
        },
      };
    }
  }
};

export const findApplications = async (
  whereClause:
    | { tenantCognitoId?: string; property?: { managerCognitoId: string } }
    | undefined
) => {
  return await prisma.application.findMany({
    where: whereClause,
    include: {
      property: {
        include: {
          location: true,
          manager: true,
        },
      },
      tenant: true,
    },
  });
};

export const formatApplications = async (
  applications: Awaited<ReturnType<typeof findApplications>>
) => {
  return await Promise.all(
    applications.map(async (app) => {
      const lease = await prisma.lease.findFirst({
        where: {
          tenant: {
            cognitoId: app.tenantCognitoId,
          },
          propertyId: app.propertyId,
        },
        orderBy: { startDate: "desc" },
      });

      return {
        ...app,
        property: {
          ...app.property,
          address: app.property.location.address,
        },
        manager: app.property.manager,
        lease: lease
          ? {
              ...lease,
              nextPaymentDate: calculateNextPaymentDate(lease.startDate),
            }
          : null,
      };
    })
  );
};
