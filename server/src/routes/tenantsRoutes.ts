import { Router } from "express";

import {
  getTenant,
  createTenant,
  updateTenant,
} from "../controllers/tenantControllers";
import {
  validateData,
  validateCognitoIdParam,
} from "../middleware/validationMiddleware";
import {
  createTenantSchema,
  updateTenantSchema,
} from "../validators/tenant.validator";

const router = Router();
router.get("/:cognitoId", validateCognitoIdParam, getTenant);
router.post("/", validateData(createTenantSchema), createTenant);
router.put(
  "/:cognitoId",
  [validateCognitoIdParam, validateData(updateTenantSchema)],
  updateTenant
);

export default router;
