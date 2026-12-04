import app from "./app";
import { pool } from "./config/database";

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => console.log(`PayRemind API listening on ${port}`));

async function shutdown() {
  server.close(async () => { await pool.end(); process.exit(0); });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
