import { Router } from "express";
import { z } from "zod";
import { pool } from "../../config/database";
import { nextMonthlyRun } from "../../scheduler/dateUtils";
import { demoUser } from "../../middleware/demoUser";

const router = Router();
router.use(demoUser);

const createSchema = z.object({
  title: z.string().trim().min(2).max(100),
  category: z.enum(["SALARY", "BILL"]),
  amount: z.number().positive(),
  dueDay: z.number().int().min(1).max(31),
  timezone: z.string().default("Asia/Kolkata")
});

router.post("/", async (req, res, next) => {
  try {
    const input = createSchema.parse(req.body);
    const nextRun = nextMonthlyRun(input.dueDay, new Date());
    const result = await pool.query(
      `INSERT INTO reminders (user_id,title,category,amount,due_day,timezone,next_run_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.userId, input.title, input.category, input.amount, input.dueDay, input.timezone, nextRun]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (e: any) {
    if (e.name === "ZodError") return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", details: e.issues } });
    next(e);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const result = await pool.query(
      `SELECT * FROM reminders WHERE user_id=$1 AND is_active=TRUE
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [req.userId, limit, offset]
    );
    res.json({ success: true, data: result.rows, pagination: { limit, offset } });
  } catch (e) { next(e); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM reminders WHERE id=$1 AND user_id=$2 AND is_active=TRUE",
      [req.params.id, req.userId]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Reminder not found." } });
    res.json({ success: true, data: result.rows[0] });
  } catch (e) { next(e); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const patchSchema = createSchema.partial().strict();
    const input = patchSchema.parse(req.body);
    if (!Object.keys(input).length) return res.status(400).json({ success: false, error: { code: "EMPTY_UPDATE", message: "Provide at least one field." } });
    const current = await pool.query("SELECT * FROM reminders WHERE id=$1 AND user_id=$2 AND is_active=TRUE", [req.params.id, req.userId]);
    if (!current.rowCount) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Reminder not found." } });
    const old = current.rows[0];
    const merged = { title: input.title ?? old.title, category: input.category ?? old.category,
      amount: input.amount ?? Number(old.amount), dueDay: input.dueDay ?? old.due_day,
      timezone: input.timezone ?? old.timezone };
    const nextRun = (input.dueDay !== undefined || input.timezone !== undefined)
      ? nextMonthlyRun(merged.dueDay, new Date()) : old.next_run_at;
    const result = await pool.query(
      `UPDATE reminders SET title=$1, category=$2, amount=$3, due_day=$4, timezone=$5,
       next_run_at=$6, updated_at=NOW() WHERE id=$7 AND user_id=$8 RETURNING *`,
      [merged.title, merged.category, merged.amount, merged.dueDay, merged.timezone, nextRun, req.params.id, req.userId]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (e: any) {
    if (e.name === "ZodError") return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", details: e.issues } });
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "UPDATE reminders SET is_active=FALSE, updated_at=NOW() WHERE id=$1 AND user_id=$2 AND is_active=TRUE RETURNING id",
      [req.params.id, req.userId]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Reminder not found." } });
    res.status(204).send();
  } catch (e) { next(e); }
});

router.get("/:id/occurrences", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT o.* FROM payment_occurrences o JOIN reminders r ON r.id=o.reminder_id
       WHERE r.id=$1 AND r.user_id=$2 ORDER BY o.due_date DESC LIMIT 100`,
      [req.params.id, req.userId]
    );
    res.json({ success: true, data: result.rows });
  } catch (e) { next(e); }
});

router.patch("/occurrences/:occurrenceId/pay", async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE payment_occurrences o SET status='PAID'
       FROM reminders r WHERE o.reminder_id=r.id AND o.id=$1 AND r.user_id=$2
       RETURNING o.*`,
      [req.params.occurrenceId, req.userId]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Occurrence not found." } });
    res.json({ success: true, data: result.rows[0] });
  } catch (e) { next(e); }
});

export default router;
