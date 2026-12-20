import { Request, Response } from "express";
import { Reminder } from "../models/Reminder";
import { Event } from "../models/Event";
import { Ticket } from "../models/Ticket";

const MINUTE = 60 * 1000;

// Flexible: combine any of weeksBefore, daysBefore, hoursBefore, minutesBefore
export const setReminder = async (req: Request, res: Response): Promise<void> => {
  const { eventId, weeksBefore = 0, daysBefore = 0, hoursBefore = 0, minutesBefore = 0 } = req.body;

  const totalMinutes =
    Number(weeksBefore) * 7 * 24 * 60 +
    Number(daysBefore) * 24 * 60 +
    Number(hoursBefore) * 60 +
    Number(minutesBefore);

  if (!eventId || !(totalMinutes > 0)) {
    res.status(400).json({ message: "eventId and a time before the event (e.g. daysBefore: 1) are required" });
    return;
  }

  const event = await Event.findById(eventId);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  if (!(await Ticket.findOne({ event: eventId, user: req.user!.id, status: "paid" }))) {
    res.status(403).json({ message: "Buy a ticket for this event before setting a reminder" });
    return;
  }

  const remindAt = new Date(event.date.getTime() - totalMinutes * MINUTE);
  if (remindAt.getTime() <= Date.now()) {
    res.status(400).json({ message: "That reminder time has already passed" });
    return;
  }

  try {
    const reminder = await Reminder.create({
      event: eventId,
      user: req.user!.id,
      remindAt,
      source: "eventee",
    });
    res.status(201).json({ reminder });
  } catch {
    res.status(409).json({ message: "You already have a reminder for that time" });
  }
};

export const myReminders = async (req: Request, res: Response): Promise<void> => {
  const reminders = await Reminder.find({ user: req.user!.id, sent: false })
    .populate("event", "title date")
    .sort({ remindAt: 1 });
  res.json({ count: reminders.length, reminders });
};

export const deleteReminder = async (req: Request, res: Response): Promise<void> => {
  const deleted = await Reminder.findOneAndDelete({ _id: req.params.id, user: req.user!.id });
  if (!deleted) {
    res.status(404).json({ message: "Reminder not found" });
    return;
  }
  res.json({ message: "Reminder removed" });
};