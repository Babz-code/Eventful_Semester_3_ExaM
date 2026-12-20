import { Schema, model, Document, Types } from "mongoose";

export interface IReminder extends Document {
  event: Types.ObjectId;
  user: Types.ObjectId;
  remindAt: Date;
  sent: boolean;
  source: "creator" | "eventee";
}

const reminderSchema = new Schema<IReminder>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    remindAt: { type: Date, required: true },
    sent: { type: Boolean, default: false },
    source: { type: String, enum: ["creator", "eventee"], required: true },
  },
  { timestamps: true }
);

// The same person can't get two identical reminders for one event
reminderSchema.index({ event: 1, user: 1, remindAt: 1 }, { unique: true });

export const Reminder = model<IReminder>("Reminder", reminderSchema);