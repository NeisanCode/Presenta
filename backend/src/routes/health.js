import { Router } from "express";
import { sql } from "drizzle-orm";
import { db } from "../db/index.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  let database = "down";

  try {
    await db.execute(sql`select 1`);
    database = "up";
  } catch {
    database = "down";
  }

  res.status(database === "up" ? 200 : 503).json({
    status: database === "up" ? "ok" : "degraded",
    database,
    timestamp: new Date().toISOString(),
  });
});
