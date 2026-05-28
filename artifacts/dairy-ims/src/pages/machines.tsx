import { useState } from "react";
import { useListMachines, getListMachinesQueryKey, useCreateMachine } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Factory, Plus, Wrench } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const machineSchema = z.object({
  name: z.string().min(1, "Name is required"),
  serialNumber: z.string().min(1, "Serial Number is required"),
  category: z.enum(["processing", "packaging", "refrigeration", "cleaning", "utility", "other"]),
  status: z.enum(["operational", "under_maintenance", "out_of_service", "idle"]),
  location: z.string().min(1, "Location is required"),
  manufacturer: z.string().optional(),
});

export default function Machines() {
  const { isManager } = useAuth();
  const { data: machines, isLoading } = useListMachines({ query: { queryKey: getListMachinesQueryKey() }});
  const createMachine = useCreateMachine();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof machineSchema>>({
    resolver: zodResolver(machineSchema),
    defaultValues: {
      name: "",
      serialNumber: "",
      category: "processing",
      status: "operational",
      location: "",
      manufacturer: "",
    },
  });

  const onSubmit = (values: z.infer<typeof machineSchema>) => {
    createMachine.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMachinesQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "Machine Added", description: "Successfully registered new machine." });
      },
      onError: () => {
        toast({ variant: "destructive", title: "Error", description: "Failed to add machine." });
      }
    });
  };

  const statusColors = {
    operational: "bg-green-500/10 text-green-700 hover:bg-green-500/20",
    under_maintenance: "bg-amber-500/10 text-amber-700 hover:bg-amber-500/20",
    out_of_service: "bg-red-500/10 text-red-700 hover:bg-red-500/20",
    idle: "bg-gray-500/10 text-gray-700 hover:bg-gray-500/20",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Machines & Equipment</h1>
          <p className="text-muted-foreground">Manage factory floor machinery and track operational status.</p>
        </div>
        {isManager && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Add Machine</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register New Machine</DialogTitle>
                <DialogDescription>Add a new piece of equipment to the factory inventory.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="serialNumber" render={({ field }) => (
                      <FormItem><FormLabel>Serial Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="location" render={({ field }) => (
                      <FormItem><FormLabel>Location / Zone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem><FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="processing">Processing</SelectItem>
                            <SelectItem value="packaging">Packaging</SelectItem>
                            <SelectItem value="refrigeration">Refrigeration</SelectItem>
                            <SelectItem value="cleaning">Cleaning</SelectItem>
                            <SelectItem value="utility">Utility</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                      <FormItem><FormLabel>Initial Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="operational">Operational</SelectItem>
                            <SelectItem value="under_maintenance">Under Maintenance</SelectItem>
                            <SelectItem value="out_of_service">Out of Service</SelectItem>
                            <SelectItem value="idle">Idle</SelectItem>
                          </SelectContent>
                        </Select><FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="manufacturer" render={({ field }) => (
                    <FormItem><FormLabel>Manufacturer</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createMachine.isPending}>
                    {createMachine.isPending ? "Saving..." : "Save Machine"}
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
            <div className="p-8 text-center text-muted-foreground">Loading machinery data...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Machine</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Maintenance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {machines?.map((machine) => (
                  <TableRow key={machine.id} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>
                      <div className="font-medium">{machine.name}</div>
                      <div className="text-xs text-muted-foreground">{machine.serialNumber}</div>
                    </TableCell>
                    <TableCell className="capitalize">{machine.category.replace("_", " ")}</TableCell>
                    <TableCell>{machine.location}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[machine.status as keyof typeof statusColors] || ""}>
                        {machine.status.replace("_", " ").toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {machine.lastMaintenanceDate ? format(new Date(machine.lastMaintenanceDate), "MMM d, yyyy") : "No record"}
                    </TableCell>
                  </TableRow>
                ))}
                {(!machines || machines.length === 0) && (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No machines registered.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
