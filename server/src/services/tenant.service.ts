import { PrismaClient } from "@prisma/client";
import { UpdateTenantData, CreateTenantData } from "../types/tenant.types";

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
