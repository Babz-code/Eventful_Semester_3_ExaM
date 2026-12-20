import { Schema, model, Document, Types } from "mongoose";

export interface IEvent extends Document {
  title: string;
  description: string;
  venue: string;
  category: string;
  date: Date;
  price: number;
  capacity: number;
  ticketsSold: number;
  reminderOffsets: number[]; // hours before the event, e.g. [24, 168]
  creator: Types.ObjectId;
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, default: "general" },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    capacity: { type: Number, required: true, min: 1 },
    ticketsSold: { type: Number, default: 0 },
    reminderOffsets: { type: [Number], default: [24] },
    creator: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Event = model<IEvent>("Event", eventSchema);