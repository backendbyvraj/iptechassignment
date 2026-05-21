import { Router } from "express";
import {
  getTasksHandler,
  createTaskHandler,
  updateTaskHandler,
  deleteTaskHandler,
  getExportStatus,
  getExportsHistory,
} from "../controllers/task.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/", getTasksHandler);
router.post("/", createTaskHandler);
router.patch("/:id", updateTaskHandler);
router.delete("/:id", deleteTaskHandler);

router.get("/exports/:id", getExportStatus);
router.get("/exports", getExportsHistory);

export default router;
