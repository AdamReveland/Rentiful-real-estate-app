import express from "express";
import {
  getManager,
  createManager,
  updateManager,
} from "../controllers/managerControllers";
import {
  validateCognitoIdParam,
  validateData,
} from "../middleware/validationMiddleware";
import {
  createManagerSchema,
  updateManagerSchema,
} from "../validators/manager.validator";

const router = express.Router();

router.get("/:cognitoId", validateCognitoIdParam, getManager);
router.post("/", validateData(createManagerSchema), createManager);
router.put(
  "/:cognitoId",
  [validateCognitoIdParam, validateData(updateManagerSchema)],
  updateManager
);

export default router;
