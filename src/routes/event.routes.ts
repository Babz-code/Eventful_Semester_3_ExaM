import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { createEvent, listEvents, myEvents, getEvent, shareEvent } from "../controllers/event.controller";

const router = Router();

router.get("/", authenticate, listEvents);
router.get("/mine", authenticate, authorize("creator"), myEvents); // must come before "/:id"
router.post("/", authenticate, authorize("creator"), createEvent);
router.get("/:id", authenticate, getEvent);
router.get("/:id/share", authenticate, shareEvent);

export default router;