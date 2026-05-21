import { Router } from "express";
import { register, login, refresh, logout } from "../controllers/auth.controller";
import { loginRateLimiter, registerRateLimiter, refreshRateLimiter } from "../middlewares/rateLimiter.middleware";

const router = Router();

router.post("/register", registerRateLimiter, register);
router.post("/login", loginRateLimiter, login);
router.post("/refresh", refreshRateLimiter, refresh);
router.post("/logout", logout);

export default router;
