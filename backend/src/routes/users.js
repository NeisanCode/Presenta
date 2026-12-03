import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";

export const usersRouter = Router();

usersRouter.get("/", async (_req, res) => {
  const all = await db.select().from(users).orderBy(users.id);
  res.json(all);
});

usersRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid user id" });
  }

  const [user] = await db.select().from(users).where(eq(users.id, id));

  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

usersRouter.post("/", async (req, res) => {
  const { email, name } = req.body ?? {};

  if (typeof email !== "string" || typeof name !== "string") {
    return res.status(400).json({ error: "email and name are required" });
  }

  const [user] = await db
    .insert(users)
    .values({ email, name })
    .returning();

  res.status(201).json(user);
});
