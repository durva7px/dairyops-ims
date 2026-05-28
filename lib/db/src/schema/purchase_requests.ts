import { pgTable, serial, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { machinesTable } from "./machines";
import { inventoryItemsTable } from "./inventory";

export const purchaseRequestsTable = pgTable("purchase_requests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull().default("other"),
  status: text("status").notNull().default("pending"),
  priority: text("priority").notNull().default("medium"),
  requestedById: integer("requested_by_id").notNull().references(() => usersTable.id),
  approvedById: integer("approved_by_id").references(() => usersTable.id),
  approvalNote: text("approval_note"),
  estimatedCost: numeric("estimated_cost", { precision: 10, scale: 2 }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  machineId: integer("machine_id").references(() => machinesTable.id),
  inventoryItemId: integer("inventory_item_id").references(() => inventoryItemsTable.id),
  quantityRequested: numeric("quantity_requested", { precision: 10, scale: 2 }),
  unit: text("unit"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPurchaseRequestSchema = createInsertSchema(purchaseRequestsTable).omit({ id: true, createdAt: true });
export type InsertPurchaseRequest = z.infer<typeof insertPurchaseRequestSchema>;
export type PurchaseRequest = typeof purchaseRequestsTable.$inferSelect;
