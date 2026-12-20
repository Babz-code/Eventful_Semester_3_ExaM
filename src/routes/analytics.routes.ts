import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { overview, eventAnalytics } from "../controllers/analytics.controller";

const router = Router();
router.use(authenticate, authorize("creator"));

router.get("/overview", overview);
router.get("/events/:eventId", eventAnalytics);

export default router;