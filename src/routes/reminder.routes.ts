import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { setReminder, myReminders, deleteReminder } from "../controllers/reminder.controller";

const router = Router();
router.use(authenticate, authorize("eventee"));

router.post("/", setReminder);
router.get("/", myReminders);
router.delete("/:id", deleteReminder);

export default router;