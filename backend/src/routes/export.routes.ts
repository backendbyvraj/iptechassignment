import { Router } from "express";
import { getExportStatus, getExportsHistory } from "../controllers/task.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/:id", getExportStatus);
router.get("/", getExportsHistory);

export default router;
