import express from "express";
import {
  getProperties,
  getProperty,
  createProperty,
} from "../controllers/propertyControllers";
import multer from "multer";
import { authMiddleware } from "../middleware/authMiddleware";
import { validate } from "uuid";
import { validateData } from "../middleware/validationMiddleware";
import {
  createPropertySchema,
  propertyFilterSchema,
} from "../validators/property.validator";

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const router = express.Router();

router.get(
  "/",
  [authMiddleware(["manager", "tenant"]), validateData(propertyFilterSchema)],
  getProperties
);
router.get("/:propertyId", authMiddleware(["manager", "tenant"]), getProperty);
router.post(
  "/",
  [authMiddleware(["manager"]), validateData(createPropertySchema)],
  upload.array("photos"),
  createProperty
);

export default router;
