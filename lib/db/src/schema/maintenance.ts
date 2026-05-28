import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { machinesTable } from "./machines";

export const maintenanceOrdersTable = pgTable("maintenance_orders", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  machineId: integer("machine_id").notNull().references(() => machinesTable.id),
  type: text("type").notNull().default("corrective"),
  status: text("status").notNull().default("open"),
  priority: text("priority").notNull().default("medium"),
  reportedById: integer("reported_by_id").notNull().references(() => usersTable.id),
  assignedToId: integer("assigned_to_id").references(() => usersTable.id),
  scheduledDate: text("scheduled_date"),
  completedDate: text("completed_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMaintenanceOrderSchema = createInsertSchema(maintenanceOrdersTable).omit({ id: true, createdAt: true });
export type InsertMaintenanceOrder = z.infer<typeof insertMaintenanceOrderSchema>;
export type MaintenanceOrder = typeof maintenanceOrdersTable.$inferSelect;
