import express from "express";
import cors from "cors";
import reminderRoutes from "./modules/reminders/reminderRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/v1/reminders", reminderRoutes);
app.use(errorHandler);
export default app;
