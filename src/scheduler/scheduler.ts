import { pool } from "../config/database";
import { dateForMonth } from "./dateUtils";

// MVP scheduler: run this in ONE scheduler process.
// For multiple instances, claim due rows with FOR UPDATE SKIP LOCKED,
// create outbox rows transactionally, and publish outbox rows to BullMQ.
export async function processDueReminders(batchSize = 500): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const due = await client.query(
      `SELECT * FROM reminders
       WHERE is_active=TRUE AND next_run_at <= NOW()
       ORDER BY next_run_at LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [batchSize]
    );

    for (const reminder of due.rows) {
      const dueDate = new Date(reminder.next_run_at).toISOString().slice(0, 10);
      const occurrence = await client.query(
        `INSERT INTO payment_occurrences (reminder_id,due_date,amount)
         VALUES ($1,$2,$3) ON CONFLICT (reminder_id,due_date) DO NOTHING
         RETURNING id`,
        [reminder.id, dueDate, reminder.amount]
      );

      if (occurrence.rowCount) {
        await client.query(
          `INSERT INTO notification_outbox (occurrence_id,channel)
           VALUES ($1,'EMAIL') ON CONFLICT DO NOTHING`,
          [occurrence.rows[0].id]
        );
      }

      const next = dateForMonth(
        new Date(reminder.next_run_at).getUTCFullYear(),
        new Date(reminder.next_run_at).getUTCMonth() + 1,
        reminder.due_day
      );
      await client.query(
        "UPDATE reminders SET next_run_at=$1, updated_at=NOW() WHERE id=$2",
        [next, reminder.id]
      );
    }
    await client.query("COMMIT");
    return due.rowCount || 0;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
