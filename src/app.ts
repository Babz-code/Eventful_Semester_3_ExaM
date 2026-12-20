import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import { globalLimiter } from "./middleware/rateLimiter";
import eventRoutes from "./routes/event.routes";
import ticketRoutes from "./routes/ticket.routes";
import paymentRoutes from "./routes/payment.routes";
import analyticsRoutes from "./routes/analytics.routes";
import reminderRoutes from "./routes/reminder.routes";




const app = express();

app.use(cors());
app.set("trust proxy", 1);
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  })
);
app.use(globalLimiter);
app.use("/api/events", eventRoutes);
app.use("/api/analytics", analyticsRoutes);
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reminders", reminderRoutes);

// Central error handler: any thrown error ends up here
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ message: err.message || "Internal server error" });
});

export default app;