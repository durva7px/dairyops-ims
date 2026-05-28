import { useState } from "react";
import { useListProductionRuns, getListProductionRunsQueryKey, useCreateProductionRun, useListMachines, getListMachinesQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus, Activity } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

const productionSchema = z.object({
  batchNumber: z.string().min(1, "Batch Number is required"),
  product: z.string().min(1, "Product is required"),
  machineId: z.coerce.number().min(1, "Machine is required"),
  startTime: z.string().min(1, "Start time is required"),
  plannedQuantity: z.coerce.number().optional(),
  unit: z.string().optional(),
});

export default function Production() {
  const { isEngineer, isManager } = useAuth();
  const { data: runs, isLoading } = useListProductionRuns({ query: { queryKey: getListProductionRunsQueryKey() }});
  const { data: machines } = useListMachines({ query: { queryKey: getListMachinesQueryKey() }});
  const createRun = useCreateProductionRun();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof productionSchema>>({
    resolver: zodResolver(productionSchema),
    defaultValues: { batchNumber: "", product: "", machineId: 0, startTime: new Date().toISOString().slice(0,16), plannedQuantity: 1000, unit: "L" },
  });

  const onSubmit = (values: z.infer<typeof productionSchema>) => {
    // Add timezone Z to satisfy datetime
    const formattedValues = { ...values, startTime: values.startTime + ":00Z" };
    createRun.mutate({ data: formattedValues }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductionRunsQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "Run Scheduled", description: "Production run logged successfully." });
      },
      onError: () => {
        toast({ variant: "destructive", title: "Error", description: "Failed to log production run." });
      }
    });
  };

  const statusColors = {
    planned: "bg-blue-500/10 text-blue-700 border-blue-200",
    in_progress: "bg-amber-500/10 text-amber-700 border-amber-200",
    completed: "bg-green-500/10 text-green-700 border-green-200",
    failed: "bg-red-500/10 text-red-700 border-red-200",
    cancelled: "bg-gray-500/10 text-gray-700 border-gray-200",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Production Runs</h1>
          <p className="text-muted-foreground">Monitor and manage factory batches and throughput.</p>
        </div>
        {(isEngineer || isManager) && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Log Run</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Production Run</DialogTitle>
                <DialogDescription>Schedule or record a new production batch.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="batchNumber" render={({ field }) => (
                      <FormItem><FormLabel>Batch Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="product" render={({ field }) => (
                      <FormItem><FormLabel>Product</FormLabel><FormControl><Input placeholder="e.g. Whole Milk" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="machineId" render={({ field }) => (
                    <FormItem><FormLabel>Processing Machine</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value.toString()}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select machine" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {machines?.filter(m => m.category === 'processing' || m.category === 'packaging').map(m => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="startTime" render={({ field }) => (
                    <FormItem><FormLabel>Start Time</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="plannedQuantity" render={({ field }) => (
                      <FormItem><FormLabel>Planned Qty</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="unit" render={({ field }) => (
                      <FormItem><FormLabel>Unit</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <Button type="submit" className="w-full" disabled={createRun.isPending}>
                    {createRun.isPending ? "Saving..." : "Log Run"}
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
            <div className="p-8 text-center text-muted-foreground">Loading production runs...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead>Volume</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs?.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell>
                      <div className="font-medium flex items-center gap-2">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        {run.batchNumber}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{run.product}</TableCell>
                    <TableCell>{run.machineName}</TableCell>
                    <TableCell className="text-xs">
                      <div>Start: {format(new Date(run.startTime), "MMM d, HH:mm")}</div>
                      {run.endTime && <div className="text-muted-foreground">End: {format(new Date(run.endTime), "MMM d, HH:mm")}</div>}
                    </TableCell>
                    <TableCell className="font-mono">
                      {run.actualQuantity ? `${run.actualQuantity} / ` : ''}{run.plannedQuantity} {run.unit}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[run.status as keyof typeof statusColors] || ""}>
                        {run.status.replace("_", " ").toUpperCase()}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {(!runs || runs.length === 0) && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No production runs found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
