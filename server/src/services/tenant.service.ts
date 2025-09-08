import { PrismaClient } from "@prisma/client";
import { UpdateTenantData, CreateTenantData } from "../types/tenant.types";
import { wktToGeoJSON } from "@terraformer/wkt";

const prisma = new PrismaClient();

/**
 * Finds a tenant by their Cognito ID
 * @param {string} cognitoId - The Cognito ID of the tenant
 * @returns {Promise<Tenant | null>} The tenant object or null if not found
 * @since 1.0.0
 */
export const findTenantById = (cognitoId: string) => {
  return prisma.tenant.findUnique({ where: { cognitoId } });
};

/**
 * Updates a tenant's information by their Cognito ID
 * @param {string} cognitoId - The Cognito ID of the tenant to update
 * @param {UpdateTenantData} data - The data to update
 * @returns {Promise<Tenant>} The updated tenant object
 * @throws {Error} When tenant is not found or update fails
 * @since 1.0.0
 */
export const updateTenantById = (cognitoId: string, data: UpdateTenantData) => {
  return prisma.tenant.update({
    where: { cognitoId },
    data,
  });
};

/**
 * Creates a new tenant in the database
 * @param {CreateTenantData} data - The tenant data to create
 * @returns {Promise<Tenant>} The created tenant object
 * @throws {Error} When creation fails or unique constraint is violated
 * @since 1.0.0
 */
export const createTenant = (data: CreateTenantData) => {
  return prisma.tenant.create({ data });
};

export const getCurrentResidences = async (cognitoId: string) => {
  const residences = await prisma.property.findMany({
    where: { tenants: { some: { cognitoId } } },
    include: {
      location: true,
    },
  });

  const residencesWithFormattedLocation = await Promise.all(
    residences.map(async (property) => {
      const coordinates: { coordinates: string }[] =
        await prisma.$queryRaw`SELECT ST_asText(coordinates) as coordinates from "Location" where id = ${property.location.id}`;

      const geoJSON: any = wktToGeoJSON(coordinates[0]?.coordinates || "");
      const longitude = geoJSON.coordinates[0];
      const latitude = geoJSON.coordinates[1];

      return {
        ...property,
        location: {
          ...property.location,
          coordinates: {
            longitude,
            latitude,
          },
        },
      };
    })
  );

  return residencesWithFormattedLocation;
};
