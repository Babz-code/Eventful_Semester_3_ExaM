import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  purchaseTicket, verifyPayment, myTickets, getTicket,
  scanTicket, eventAttendees, creatorPayments,
} from "../controllers/ticket.controller";

const router = Router();
router.use(authenticate);

router.post("/purchase/:eventId", authorize("eventee"), purchaseTicket);
router.get("/verify/:reference", authorize("eventee"), verifyPayment);
router.get("/mine", authorize("eventee"), myTickets);

router.post("/scan", authorize("creator"), scanTicket);
router.get("/payments", authorize("creator"), creatorPayments);
router.get("/event/:eventId", authorize("creator"), eventAttendees);

router.get("/:id", authorize("eventee"), getTicket);

export default router;