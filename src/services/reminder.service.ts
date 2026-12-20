import cron from "node-cron";
import { Types } from "mongoose";
import { Reminder } from "../models/Reminder";
import { IEvent } from "../models/Event";
import { sendMail } from "./mailer";

const HOUR = 60 * 60 * 1000;

// Called when a ticket is paid: create the reminders the creator chose
export const scheduleCreatorReminders = async (event: IEvent, userId: Types.ObjectId): Promise<void> => {
  for (const hours of event.reminderOffsets) {
    const remindAt = new Date(event.date.getTime() - hours * HOUR);
    if (remindAt.getTime() <= Date.now()) continue; // already in the past
    try {
      await Reminder.create({ event: event._id, user: userId, remindAt, source: "creator" });
    } catch {
      /* duplicate: ignore */
    }
  }
};

const processDueReminders = async (): Promise<void> => {
  const due = await Reminder.find({ sent: false, remindAt: { $lte: new Date() } })
    .limit(100)
    .populate("event", "title date venue")
    .populate("user", "name email");

  for (const r of due) {
    // Claim it first so it can't be sent twice
    const claimed = await Reminder.findOneAndUpdate({ _id: r._id, sent: false }, { sent: true });
    if (!claimed) continue;

    const event = r.event as unknown as IEvent;
    const user = r.user as unknown as { name: string; email: string };
    if (!event || !user || event.date.getTime() <= Date.now()) continue;

    try {
      await sendMail(
        user.email,
        `Reminder: ${event.title}`,
        `Hi ${user.name},\n\n${event.title} is coming up on ${event.date.toUTCString()} at ${event.venue}.\n` +
          `Don't forget to bring your QR code ticket.\n\nSee you there!\nEventful`
      );
    } catch (err) {
      console.error("Failed to send reminder:", (err as Error).message);
    }
  }
};

export const startReminderJob = (): void => {
  cron.schedule("* * * * *", () => {
    processDueReminders().catch((err) => console.error("Reminder job error:", err));
  });
  console.log("Reminder job started");
};