import { Router } from "express";

import {
  getTenant,
  createTenant,
  updateTenant,
  getCurrentResidences,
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
router.get(
  "/residences/:cognitoId",
  validateCognitoIdParam,
  getCurrentResidences
);
router.post("/", validateData(createTenantSchema), createTenant);
router.put(
  "/:cognitoId",
  [validateCognitoIdParam, validateData(updateTenantSchema)],
  updateTenant
);

export default router;
