import { Router } from "express";
import { paystackWebhook } from "../controllers/payment.controller";

const router = Router();
router.post("/webhook", paystackWebhook);

export default router;