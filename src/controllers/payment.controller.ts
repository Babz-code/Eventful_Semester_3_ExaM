import crypto from "crypto";
import { Request, Response } from "express";
import { finalizeTicket } from "../services/ticket.service";

export const paystackWebhook = async (req: Request, res: Response): Promise<void> => {
  const hash = crypto
    .createHmac("sha512", process.env.PAYSTACK_SECRET_KEY as string)
    .update(req.rawBody ?? Buffer.from(""))
    .digest("hex");

  if (hash !== req.headers["x-paystack-signature"]) {
    res.sendStatus(401);
    return;
  }

  const { event, data } = req.body;
  if (event === "charge.success") {
    await finalizeTicket(data.reference);
  }
  res.sendStatus(200);
};