import { Schema, model, Document, Types } from "mongoose";

export type TicketStatus = "pending" | "paid" | "failed";

export interface ITicket extends Document {
  event: Types.ObjectId;
  user: Types.ObjectId;
  reference: string;       // Paystack payment reference
  amount: number;          // in naira
  status: TicketStatus;
  ticketCode?: string;     // what the QR code contains
  qrCode?: string;         // QR image as a data URL
  scanned: boolean;
  scannedAt?: Date;
  paidAt?: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reference: { type: String, required: true, unique: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
    ticketCode: { type: String, unique: true, sparse: true },
    qrCode: { type: String },
    scanned: { type: Boolean, default: false },
    scannedAt: { type: Date },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export const Ticket = model<ITicket>("Ticket", ticketSchema);