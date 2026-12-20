import crypto from "crypto";
import QRCode from "qrcode";
import { Ticket } from "../models/Ticket";
import { Event } from "../models/Event";
import { invalidate } from "./cache";
import { scheduleCreatorReminders } from "./reminder.service";

export const finalizeTicket = async (reference: string) => {
  const ticket = await Ticket.findOneAndUpdate(
    { reference, status: { $ne: "paid" } },
    {
      status: "paid",
      paidAt: new Date(),
      ticketCode: crypto.randomBytes(8).toString("hex").toUpperCase(),
    },
    { new: true }
  );

  // null means it was already paid (or doesn't exist): just return what's there
  if (!ticket) return Ticket.findOne({ reference });

  ticket.qrCode = await QRCode.toDataURL(ticket.ticketCode as string);
  await ticket.save();
  const event = await Event.findByIdAndUpdate(ticket.event, { $inc: { ticketsSold: 1 } }, { new: true });
  if (event) await scheduleCreatorReminders(event, ticket.user);
  await invalidate(`event:${ticket.event}`, "events:list:*", "analytics:*");
  return ticket;
};