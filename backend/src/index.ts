import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import "express-async-errors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { categoriesRouter } from "./routes/categories";
import { dashboardRouter } from "./routes/dashboard";
import { dhikrRouter } from "./routes/dhikr";
import { goalsRouter } from "./routes/goals";
import { habitsRouter } from "./routes/habits";
import { notificationsRouter } from "./routes/notifications";
import { prayerRouter } from "./routes/prayer";
import { prayerLogRouter } from "./routes/prayerLog";
import { profileRouter } from "./routes/profile";
import { quranLogRouter } from "./routes/quranLog";
import { remindersRouter } from "./routes/reminders";
import { tasksRouter } from "./routes/tasks";
import { startScheduler } from "./services/scheduler";
import { initWebPush } from "./services/webPush";

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", apiLimiter);

// Production guard
if (process.env.NODE_ENV === "production" && process.env.DEV_AUTH_BYPASS === "true") {
  throw new Error("DEV_AUTH_BYPASS must not be enabled in production!");
}

app.get("/health", (_req, res) => res.json({ status: "ok", version: "2.0" }));

// Existing routes
app.use("/api/profile", profileRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/reminders", remindersRouter);
app.use("/api/notifications", notificationsRouter);

// Prayer routes (prayer times + prayer log + streak + stats)
app.use("/api/prayer", prayerRouter);
app.use("/api/prayer", prayerLogRouter);

// New Islamic productivity routes
app.use("/api/habits", habitsRouter);
app.use("/api/dhikr", dhikrRouter);
app.use("/api/quran-log", quranLogRouter);
app.use("/api/goals", goalsRouter);

// Dashboard stats
app.use("/api/dashboard", dashboardRouter);

app.use(notFoundHandler);
app.use(errorHandler);

initWebPush();
startScheduler();

const port = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(port, () => console.log(`🚀 Niyyah backend running on http://localhost:${port}`));
