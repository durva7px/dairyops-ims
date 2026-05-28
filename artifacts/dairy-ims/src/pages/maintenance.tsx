import { useState } from "react";
import { useListMaintenanceOrders, getListMaintenanceOrdersQueryKey, useCreateMaintenanceOrder, useListMachines, getListMachinesQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus, Wrench } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const moSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  machineId: z.coerce.number().min(1, "Machine is required"),
  type: z.enum(["preventive", "corrective", "emergency", "inspection"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
});

export default function Maintenance() {
  const { isEngineer, isManager } = useAuth();
  const { data: orders, isLoading } = useListMaintenanceOrders({ query: { queryKey: getListMaintenanceOrdersQueryKey() }});
  const { data: machines } = useListMachines({ query: { queryKey: getListMachinesQueryKey() }});
  const createMO = useCreateMaintenanceOrder();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof moSchema>>({
    resolver: zodResolver(moSchema),
    defaultValues: { title: "", description: "", machineId: 0, type: "preventive", priority: "medium" },
  });

  const onSubmit = (values: z.infer<typeof moSchema>) => {
    createMO.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMaintenanceOrdersQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "Order Created", description: "Maintenance work order has been logged." });
      },
      onError: () => {
        toast({ variant: "destructive", title: "Error", description: "Failed to log work order." });
      }
    });
  };

  const statusColors = {
    open: "bg-blue-500/10 text-blue-700",
    in_progress: "bg-amber-500/10 text-amber-700",
    completed: "bg-green-500/10 text-green-700",
    cancelled: "bg-gray-500/10 text-gray-700",
  };

  const typeColors = {
    preventive: "border-blue-200 text-blue-700",
    corrective: "border-orange-200 text-orange-700",
    emergency: "border-red-200 text-red-700 bg-red-50",
    inspection: "border-purple-200 text-purple-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Maintenance Orders</h1>
          <p className="text-muted-foreground">Track and manage machine servicing and repairs.</p>
        </div>
        {(isEngineer || isManager) && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> New Work Order</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Maintenance Request</DialogTitle>
                <DialogDescription>Create a work order for a specific machine.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Task Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="machineId" render={({ field }) => (
                    <FormItem><FormLabel>Machine</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value.toString()}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select machine" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {machines?.map(m => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.name} ({m.serialNumber})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="type" render={({ field }) => (
                      <FormItem><FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="preventive">Preventive</SelectItem>
                            <SelectItem value="corrective">Corrective</SelectItem>
                            <SelectItem value="emergency">Emergency</SelectItem>
                            <SelectItem value="inspection">Inspection</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="priority" render={({ field }) => (
                      <FormItem><FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Issue Description</FormLabel><FormControl><Textarea rows={3} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createMO.isPending}>
                    {createMO.isPending ? "Submitting..." : "Log Work Order"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading maintenance data...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Work Order</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reported By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div className="font-medium flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-muted-foreground" />
                        {order.title}
                      </div>
                      <div className="text-xs text-muted-foreground">{format(new Date(order.createdAt), "MMM d, yyyy")}</div>
                    </TableCell>
                    <TableCell>{order.machineName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize ${typeColors[order.type as keyof typeof typeColors] || ""}`}>
                        {order.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{order.priority}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={statusColors[order.status as keyof typeof statusColors] || ""}>
                        {order.status.replace("_", " ").toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>{order.reportedByName}</TableCell>
                  </TableRow>
                ))}
                {(!orders || orders.length === 0) && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No maintenance orders found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
