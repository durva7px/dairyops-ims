import { pgTable, serial, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { machinesTable } from "./machines";

export const productionRunsTable = pgTable("production_runs", {
  id: serial("id").primaryKey(),
  batchNumber: text("batch_number").notNull().unique(),
  product: text("product").notNull(),
  status: text("status").notNull().default("planned"),
  machineId: integer("machine_id").notNull().references(() => machinesTable.id),
  operatorId: integer("operator_id").notNull().references(() => usersTable.id),
  startTime: text("start_time").notNull(),
  endTime: text("end_time"),
  plannedQuantity: numeric("planned_quantity", { precision: 10, scale: 2 }),
  actualQuantity: numeric("actual_quantity", { precision: 10, scale: 2 }),
  unit: text("unit"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductionRunSchema = createInsertSchema(productionRunsTable).omit({ id: true, createdAt: true });
export type InsertProductionRun = z.infer<typeof insertProductionRunSchema>;
export type ProductionRun = typeof productionRunsTable.$inferSelect;
