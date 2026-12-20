import crypto from "crypto";
import { Request, Response } from "express";
import { Ticket } from "../models/Ticket";
import { Event, IEvent } from "../models/Event";
import { User } from "../models/User";
import { initializeTransaction, verifyTransaction } from "../services/paystack";
import { finalizeTicket } from "../services/ticket.service";

// Eventee: start buying a ticket
export const purchaseTicket = async (req: Request, res: Response): Promise<void> => {
  const event = await Event.findById(req.params.eventId);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (event.date.getTime() <= Date.now()) {
    res.status(400).json({ message: "This event has already happened" });
    return;
  }
  if (event.ticketsSold >= event.capacity) {
    res.status(400).json({ message: "Sold out" });
    return;
  }
  if (await Ticket.findOne({ event: event.id, user: req.user!.id, status: "paid" })) {
    res.status(409).json({ message: "You already have a ticket for this event" });
    return;
  }

  const reference = `EVT-${crypto.randomBytes(8).toString("hex")}`;
  const ticket = await Ticket.create({
    event: event.id,
    user: req.user!.id,
    reference,
    amount: event.price,
  });

  // Free event: no payment needed, issue the ticket straight away
  if (event.price === 0) {
    const paid = await finalizeTicket(reference);
    res.status(201).json({ message: "Ticket issued", ticket: paid });
    return;
  }

  const user = await User.findById(req.user!.id);
  const data = await initializeTransaction({
    email: user!.email,
    amountKobo: Math.round(event.price * 100),
    reference,
    metadata: { eventId: event.id, ticketId: ticket.id },
  });

  res.status(201).json({
    message: "Open authorizationUrl to pay, then call the verify endpoint",
    authorizationUrl: data.authorization_url,
    reference,
  });
};

// Eventee: confirm payment after paying
export const verifyPayment = async (req: Request, res: Response): Promise<void> => {
  const reference = String(req.params.reference);
  const ticket = await Ticket.findOne({ reference, user: req.user!.id });
  if (!ticket) {
    res.status(404).json({ message: "Ticket not found" });
    return;
  }
  if (ticket.status === "paid") {
    res.json({ message: "Already paid", ticket });
    return;
  }

  const data = await verifyTransaction(reference);
  if (data.status === "success" && data.amount === Math.round(ticket.amount * 100)) {
    const paid = await finalizeTicket(reference);
    res.json({ message: "Payment successful", ticket: paid });
    return;
  }
  res.status(402).json({ message: `Payment not completed (status: ${data.status})` });
};

// Eventee: all my tickets
export const myTickets = async (req: Request, res: Response): Promise<void> => {
  const tickets = await Ticket.find({ user: req.user!.id, status: "paid" })
    .populate("event", "title date venue")
    .sort({ createdAt: -1 });
  res.json({ count: tickets.length, tickets });
};

// Eventee: one ticket (includes the QR code image)
export const getTicket = async (req: Request, res: Response): Promise<void> => {
  const ticket = await Ticket.findOne({ _id: req.params.id, user: req.user!.id }).populate(
    "event",
    "title date venue"
  );
  if (!ticket) {
    res.status(404).json({ message: "Ticket not found" });
    return;
  }
  res.json({ ticket });
};

// Creator: scan a QR code at the door
export const scanTicket = async (req: Request, res: Response): Promise<void> => {
  const { ticketCode } = req.body;
  if (!ticketCode) {
    res.status(400).json({ message: "ticketCode is required" });
    return;
  }

  const ticket = await Ticket.findOne({ ticketCode, status: "paid" })
    .populate("event")
    .populate("user", "name email");
  if (!ticket) {
    res.status(404).json({ valid: false, message: "Invalid ticket" });
    return;
  }

  const event = ticket.event as unknown as IEvent;
  if (String(event.creator) !== req.user!.id) {
    res.status(403).json({ valid: false, message: "This ticket is not for one of your events" });
    return;
  }
  if (ticket.scanned) {
    res.status(409).json({ valid: false, message: "Ticket already used", scannedAt: ticket.scannedAt });
    return;
  }

  ticket.scanned = true;
  ticket.scannedAt = new Date();
  await ticket.save();

  const attendee = ticket.user as unknown as { name: string; email: string };
  res.json({ valid: true, message: "Access granted", attendee: attendee.name, event: event.title });
};

// Creator: who bought tickets for one of my events
export const eventAttendees = async (req: Request, res: Response): Promise<void> => {
  const event = await Event.findOne({ _id: req.params.eventId, creator: req.user!.id });
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  const tickets = await Ticket.find({ event: event.id, status: "paid" })
    .populate("user", "name email")
    .select("-qrCode");
  res.json({ event: event.title, count: tickets.length, attendees: tickets });
};

// Creator: payment details across my events (optional ?eventId=)
export const creatorPayments = async (req: Request, res: Response): Promise<void> => {
  const myEventIds = (await Event.find({ creator: req.user!.id }).distinct("_id")).map(String);
  let ids = myEventIds;

  if (req.query.eventId) {
    if (!myEventIds.includes(String(req.query.eventId))) {
      res.status(404).json({ message: "Event not found" });
      return;
    }
    ids = [String(req.query.eventId)];
  }

  const payments = await Ticket.find({ event: { $in: ids }, status: "paid" })
    .populate("event", "title")
    .populate("user", "name email")
    .select("reference amount paidAt event user scanned")
    .sort({ paidAt: -1 });

  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
  res.json({ count: payments.length, totalRevenue, payments });
};