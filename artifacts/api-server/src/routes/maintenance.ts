import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, maintenanceOrdersTable, usersTable, machinesTable } from "@workspace/db";
import {
  CreateMaintenanceOrderBody,
  GetMaintenanceOrderParams,
  UpdateMaintenanceOrderParams,
  UpdateMaintenanceOrderBody,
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

async function enrichOrder(order: typeof maintenanceOrdersTable.$inferSelect) {
  const [reporter] = await db.select().from(usersTable).where(eq(usersTable.id, order.reportedById));
  const [assignee] = order.assignedToId
    ? await db.select().from(usersTable).where(eq(usersTable.id, order.assignedToId))
    : [null];
  const [machine] = await db.select().from(machinesTable).where(eq(machinesTable.id, order.machineId));

  return {
    ...order,
    machineName: machine?.name ?? null,
    reportedByName: reporter?.fullName ?? null,
    assignedToName: assignee?.fullName ?? null,
    createdAt: order.createdAt.toISOString(),
  };
}

router.get("/maintenance", async (_req, res): Promise<void> => {
  const orders = await db.select().from(maintenanceOrdersTable).orderBy(maintenanceOrdersTable.createdAt);
  const enriched = await Promise.all(orders.map(enrichOrder));
  res.json(enriched);
});

router.post("/maintenance", async (req, res): Promise<void> => {
  const parsed = CreateMaintenanceOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const reportedById = await getRequestedById(req as unknown as { headers: Record<string, string | string[] | undefined> });

  const [order] = await db
    .insert(maintenanceOrdersTable)
    .values({ ...parsed.data, reportedById })
    .returning();

  res.status(201).json(await enrichOrder(order));
});

router.get("/maintenance/:id", async (req, res): Promise<void> => {
  const params = GetMaintenanceOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(maintenanceOrdersTable)
    .where(eq(maintenanceOrdersTable.id, params.data.id));

  if (!order) {
    res.status(404).json({ error: "Maintenance order not found" });
    return;
  }

  res.json(await enrichOrder(order));
});

router.patch("/maintenance/:id", async (req, res): Promise<void> => {
  const params = UpdateMaintenanceOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMaintenanceOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(maintenanceOrdersTable)
    .set(parsed.data)
    .where(eq(maintenanceOrdersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Maintenance order not found" });
    return;
  }

  res.json(await enrichOrder(order));
});

export default router;
