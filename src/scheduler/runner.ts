import cron from "node-cron";
import { processDueReminders } from "./scheduler";
import { pool } from "../config/database";

async function run() {
  try {
    const count = await processDueReminders(500);
    console.log(`[scheduler] processed ${count} due reminders`);
  } catch (err) {
    console.error("[scheduler] failed", err);
  }
}

// Every minute. Keep this process separate from the HTTP API in deployment.
cron.schedule("* * * * *", run);
run();

process.on("SIGTERM", async () => { await pool.end(); process.exit(0); });
