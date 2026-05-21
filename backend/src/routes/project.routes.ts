import { Router } from "express";
import {
  getProjects,
  createProjectHandler,
  getProject,
  addMember,
  removeMember,
  exportProject,
} from "../controllers/project.controller";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/", getProjects);
router.post("/", createProjectHandler);
router.get("/:id", getProject);
router.post("/:id/members", addMember);
router.delete("/:id/members/:userId", removeMember);
router.post("/:id/export", exportProject);

export default router;
