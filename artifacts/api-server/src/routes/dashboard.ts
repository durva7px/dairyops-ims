import { Router, type IRouter } from "express";
import { eq, lte, sql } from "drizzle-orm";
import {
  db,
  machinesTable,
  inventoryItemsTable,
  purchaseRequestsTable,
  maintenanceOrdersTable,
  productionRunsTable,
  usersTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [machineStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      operational: sql<number>`count(*) filter (where status = 'operational')::int`,
    })
    .from(machinesTable);

  const [inventoryStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      lowStock: sql<number>`count(*) filter (where quantity::numeric <= reorder_level::numeric)::int`,
    })
    .from(inventoryItemsTable);

  const [prStats] = await db
    .select({
      pending: sql<number>`count(*) filter (where status = 'pending')::int`,
    })
    .from(purchaseRequestsTable);

  const [maintenanceStats] = await db
    .select({
      open: sql<number>`count(*) filter (where status in ('open', 'in_progress'))::int`,
    })
    .from(maintenanceOrdersTable);

  const [productionStats] = await db
    .select({
      active: sql<number>`count(*) filter (where status = 'in_progress')::int`,
    })
    .from(productionRunsTable);

  res.json({
    totalMachines: machineStats?.total ?? 0,
    operationalMachines: machineStats?.operational ?? 0,
    pendingPurchaseRequests: prStats?.pending ?? 0,
    openMaintenanceOrders: maintenanceStats?.open ?? 0,
    lowStockItems: inventoryStats?.lowStock ?? 0,
    activeProductionRuns: productionStats?.active ?? 0,
    totalInventoryItems: inventoryStats?.total ?? 0,
  });
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const recentPR = await db
    .select({
      id: purchaseRequestsTable.id,
      type: sql<string>`'purchase_request'`,
      title: purchaseRequestsTable.title,
      status: purchaseRequestsTable.status,
      userName: usersTable.fullName,
      createdAt: purchaseRequestsTable.createdAt,
    })
    .from(purchaseRequestsTable)
    .leftJoin(usersTable, eq(purchaseRequestsTable.requestedById, usersTable.id))
    .orderBy(purchaseRequestsTable.createdAt)
    .limit(5);

  const recentMaintenance = await db
    .select({
      id: maintenanceOrdersTable.id,
      type: sql<string>`'maintenance'`,
      title: maintenanceOrdersTable.title,
      status: maintenanceOrdersTable.status,
      userName: usersTable.fullName,
      createdAt: maintenanceOrdersTable.createdAt,
    })
    .from(maintenanceOrdersTable)
    .leftJoin(usersTable, eq(maintenanceOrdersTable.reportedById, usersTable.id))
    .orderBy(maintenanceOrdersTable.createdAt)
    .limit(5);

  const recentProduction = await db
    .select({
      id: productionRunsTable.id,
      type: sql<string>`'production'`,
      title: productionRunsTable.product,
      status: productionRunsTable.status,
      userName: usersTable.fullName,
      createdAt: productionRunsTable.createdAt,
    })
    .from(productionRunsTable)
    .leftJoin(usersTable, eq(productionRunsTable.operatorId, usersTable.id))
    .orderBy(productionRunsTable.createdAt)
    .limit(5);

  const allActivity = [
    ...recentPR.map((r) => ({
      id: r.id,
      type: "purchase_request" as const,
      title: `Purchase Request: ${r.title}`,
      description: `Status: ${r.status}`,
      status: r.status,
      userName: r.userName ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    ...recentMaintenance.map((r) => ({
      id: r.id,
      type: "maintenance" as const,
      title: `Maintenance: ${r.title}`,
      description: `Status: ${r.status}`,
      status: r.status,
      userName: r.userName ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    ...recentProduction.map((r) => ({
      id: r.id,
      type: "production" as const,
      title: `Production: ${r.title}`,
      description: `Status: ${r.status}`,
      status: r.status,
      userName: r.userName ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  res.json(allActivity);
});

router.get("/dashboard/purchase-request-stats", async (_req, res): Promise<void> => {
  const [stats] = await db
    .select({
      pending: sql<number>`count(*) filter (where status = 'pending')::int`,
      approved: sql<number>`count(*) filter (where status = 'approved')::int`,
      rejected: sql<number>`count(*) filter (where status = 'rejected')::int`,
      ordered: sql<number>`count(*) filter (where status = 'ordered')::int`,
      received: sql<number>`count(*) filter (where status = 'received')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(purchaseRequestsTable);

  res.json({
    pending: stats?.pending ?? 0,
    approved: stats?.approved ?? 0,
    rejected: stats?.rejected ?? 0,
    ordered: stats?.ordered ?? 0,
    received: stats?.received ?? 0,
    total: stats?.total ?? 0,
  });
});

router.get("/dashboard/machine-status", async (_req, res): Promise<void> => {
  const statusCounts = await db
    .select({
      status: machinesTable.status,
      count: sql<number>`count(*)::int`,
    })
    .from(machinesTable)
    .groupBy(machinesTable.status);

  res.json(statusCounts);
});

export default router;
