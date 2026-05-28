import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, purchaseRequestsTable, usersTable, machinesTable, inventoryItemsTable } from "@workspace/db";
import {
  CreatePurchaseRequestBody,
  GetPurchaseRequestParams,
  UpdatePurchaseRequestParams,
  UpdatePurchaseRequestBody,
  ApprovePurchaseRequestParams,
  ApprovePurchaseRequestBody,
  RejectPurchaseRequestParams,
  RejectPurchaseRequestBody,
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

async function enrichRequest(pr: typeof purchaseRequestsTable.$inferSelect) {
  const [requester] = pr.requestedById
    ? await db.select().from(usersTable).where(eq(usersTable.id, pr.requestedById))
    : [null];
  const [approver] = pr.approvedById
    ? await db.select().from(usersTable).where(eq(usersTable.id, pr.approvedById))
    : [null];
  const [machine] = pr.machineId
    ? await db.select().from(machinesTable).where(eq(machinesTable.id, pr.machineId))
    : [null];
  const [invItem] = pr.inventoryItemId
    ? await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.id, pr.inventoryItemId))
    : [null];

  return {
    ...pr,
    estimatedCost: pr.estimatedCost != null ? parseFloat(pr.estimatedCost) : null,
    quantityRequested: pr.quantityRequested != null ? parseFloat(pr.quantityRequested) : null,
    requestedByName: requester?.fullName ?? null,
    approvedByName: approver?.fullName ?? null,
    machineName: machine?.name ?? null,
    inventoryItemName: invItem?.name ?? null,
    approvedAt: pr.approvedAt?.toISOString() ?? null,
    createdAt: pr.createdAt.toISOString(),
  };
}

router.get("/purchase-requests", async (_req, res): Promise<void> => {
  const requests = await db
    .select()
    .from(purchaseRequestsTable)
    .orderBy(purchaseRequestsTable.createdAt);

  const enriched = await Promise.all(requests.map(enrichRequest));
  res.json(enriched);
});

router.post("/purchase-requests", async (req, res): Promise<void> => {
  const parsed = CreatePurchaseRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const requestedById = await getRequestedById(req as unknown as { headers: Record<string, string | string[] | undefined> });

  const [pr] = await db
    .insert(purchaseRequestsTable)
    .values({
      ...parsed.data,
      requestedById,
      estimatedCost: parsed.data.estimatedCost != null ? String(parsed.data.estimatedCost) : null,
      quantityRequested: parsed.data.quantityRequested != null ? String(parsed.data.quantityRequested) : null,
    })
    .returning();

  res.status(201).json(await enrichRequest(pr));
});

router.get("/purchase-requests/:id", async (req, res): Promise<void> => {
  const params = GetPurchaseRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [pr] = await db
    .select()
    .from(purchaseRequestsTable)
    .where(eq(purchaseRequestsTable.id, params.data.id));

  if (!pr) {
    res.status(404).json({ error: "Purchase request not found" });
    return;
  }

  res.json(await enrichRequest(pr));
});

router.patch("/purchase-requests/:id", async (req, res): Promise<void> => {
  const params = UpdatePurchaseRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePurchaseRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.estimatedCost != null) updateData.estimatedCost = String(parsed.data.estimatedCost);

  const [pr] = await db
    .update(purchaseRequestsTable)
    .set(updateData)
    .where(eq(purchaseRequestsTable.id, params.data.id))
    .returning();

  if (!pr) {
    res.status(404).json({ error: "Purchase request not found" });
    return;
  }

  res.json(await enrichRequest(pr));
});

router.post("/purchase-requests/:id/approve", async (req, res): Promise<void> => {
  const params = ApprovePurchaseRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ApprovePurchaseRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const approvedById = await getRequestedById(req as unknown as { headers: Record<string, string | string[] | undefined> });

  const [pr] = await db
    .update(purchaseRequestsTable)
    .set({
      status: "approved",
      approvedById,
      approvalNote: parsed.data.note ?? null,
      approvedAt: new Date(),
    })
    .where(eq(purchaseRequestsTable.id, params.data.id))
    .returning();

  if (!pr) {
    res.status(404).json({ error: "Purchase request not found" });
    return;
  }

  res.json(await enrichRequest(pr));
});

router.post("/purchase-requests/:id/reject", async (req, res): Promise<void> => {
  const params = RejectPurchaseRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = RejectPurchaseRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const approvedById = await getRequestedById(req as unknown as { headers: Record<string, string | string[] | undefined> });

  const [pr] = await db
    .update(purchaseRequestsTable)
    .set({
      status: "rejected",
      approvedById,
      approvalNote: parsed.data.note ?? null,
      approvedAt: new Date(),
    })
    .where(eq(purchaseRequestsTable.id, params.data.id))
    .returning();

  if (!pr) {
    res.status(404).json({ error: "Purchase request not found" });
    return;
  }

  res.json(await enrichRequest(pr));
});

export default router;
