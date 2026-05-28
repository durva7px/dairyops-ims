import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, productionRunsTable, usersTable, machinesTable } from "@workspace/db";
import {
  CreateProductionRunBody,
  GetProductionRunParams,
  UpdateProductionRunParams,
  UpdateProductionRunBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getRequestedById(req: { headers: Record<string, string | string[] | undefined> }): Promise<number> {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return 1;
  }
  try {
    const token = authHeader.slice(7);
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const [idStr] = decoded.split(":");
    return parseInt(idStr, 10) || 1;
  } catch {
    return 1;
  }
}

async function enrichRun(run: typeof productionRunsTable.$inferSelect) {
  const [operator] = await db.select().from(usersTable).where(eq(usersTable.id, run.operatorId));
  const [machine] = await db.select().from(machinesTable).where(eq(machinesTable.id, run.machineId));

  return {
    ...run,
    machineName: machine?.name ?? null,
    operatorName: operator?.fullName ?? null,
    plannedQuantity: run.plannedQuantity != null ? parseFloat(run.plannedQuantity) : null,
    actualQuantity: run.actualQuantity != null ? parseFloat(run.actualQuantity) : null,
    createdAt: run.createdAt.toISOString(),
  };
}

router.get("/production", async (_req, res): Promise<void> => {
  const runs = await db.select().from(productionRunsTable).orderBy(productionRunsTable.createdAt);
  const enriched = await Promise.all(runs.map(enrichRun));
  res.json(enriched);
});

router.post("/production", async (req, res): Promise<void> => {
  const parsed = CreateProductionRunBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const operatorId = await getRequestedById(req as unknown as { headers: Record<string, string | string[] | undefined> });

  const [run] = await db
    .insert(productionRunsTable)
    .values({
      ...parsed.data,
      operatorId,
      plannedQuantity: parsed.data.plannedQuantity != null ? String(parsed.data.plannedQuantity) : null,
    })
    .returning();

  res.status(201).json(await enrichRun(run));
});

router.get("/production/:id", async (req, res): Promise<void> => {
  const params = GetProductionRunParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [run] = await db
    .select()
    .from(productionRunsTable)
    .where(eq(productionRunsTable.id, params.data.id));

  if (!run) {
    res.status(404).json({ error: "Production run not found" });
    return;
  }

  res.json(await enrichRun(run));
});

router.patch("/production/:id", async (req, res): Promise<void> => {
  const params = UpdateProductionRunParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductionRunBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.actualQuantity != null) updateData.actualQuantity = String(parsed.data.actualQuantity);

  const [run] = await db
    .update(productionRunsTable)
    .set(updateData)
    .where(eq(productionRunsTable.id, params.data.id))
    .returning();

  if (!run) {
    res.status(404).json({ error: "Production run not found" });
    return;
  }

  res.json(await enrichRun(run));
});

export default router;
