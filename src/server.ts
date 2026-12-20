import "dotenv/config";
import app from "./app";
import { connectDB } from "./config/db";
import { startReminderJob } from "./services/reminder.service";

const PORT = process.env.PORT || 8000;

connectDB()
  .then(() => {
    startReminderJob();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to start:", err);
    process.exit(1);
  });