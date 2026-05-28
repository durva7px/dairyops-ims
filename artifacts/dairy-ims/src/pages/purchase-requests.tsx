import { useState } from "react";
import { 
  useListPurchaseRequests, getListPurchaseRequestsQueryKey, 
  useCreatePurchaseRequest, useApprovePurchaseRequest, useRejectPurchaseRequest 
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus, Check, X, FileText } from "lucide-react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const prSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  category: z.enum(["machine", "production", "maintenance", "other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  estimatedCost: z.coerce.number().optional(),
});

export default function PurchaseRequests() {
  const { isManager, isEngineer } = useAuth();
  const { data: requests, isLoading } = useListPurchaseRequests({ query: { queryKey: getListPurchaseRequestsQueryKey() }});
  const createPR = useCreatePurchaseRequest();
  const approvePR = useApprovePurchaseRequest();
  const rejectPR = useRejectPurchaseRequest();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<z.infer<typeof prSchema>>({
    resolver: zodResolver(prSchema),
    defaultValues: { title: "", description: "", category: "maintenance", priority: "medium", estimatedCost: undefined },
  });

  const onSubmit = (values: z.infer<typeof prSchema>) => {
    createPR.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseRequestsQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "PR Submitted", description: "Your purchase request has been submitted for approval." });
      },
      onError: () => {
        toast({ variant: "destructive", title: "Error", description: "Failed to submit PR." });
      }
    });
  };

  const handleAction = (id: number, action: 'approve' | 'reject') => {
    const mutation = action === 'approve' ? approvePR : rejectPR;
    mutation.mutate({ id, data: { note: "Manager reviewed" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseRequestsQueryKey() });
        toast({ title: `PR ${action}d`, description: `Request has been ${action}d successfully.` });
      }
    });
  };

  const statusColors = {
    pending: "bg-amber-500/10 text-amber-700",
    approved: "bg-green-500/10 text-green-700",
    rejected: "bg-red-500/10 text-red-700",
    ordered: "bg-blue-500/10 text-blue-700",
    received: "bg-gray-500/10 text-gray-700",
  };

  const priorityColors = {
    low: "text-gray-500",
    medium: "text-blue-500",
    high: "text-orange-500",
    urgent: "text-red-500 font-bold",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Purchase Requests</h1>
          <p className="text-muted-foreground">Manage approvals for parts, machines, and supplies.</p>
        </div>
        {(isEngineer || isManager) && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> New Request</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Raise Purchase Request</DialogTitle>
                <DialogDescription>Submit a formal request for parts or equipment.</DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem><FormLabel>Title / Summary</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem><FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="machine">Machine/Equipment</SelectItem>
                            <SelectItem value="production">Production</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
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
                  <FormField control={form.control} name="estimatedCost" render={({ field }) => (
                    <FormItem><FormLabel>Estimated Cost ($)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Justification / Notes</FormLabel><FormControl><Textarea rows={3} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createPR.isPending}>
                    {createPR.isPending ? "Submitting..." : "Submit Request"}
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
            <div className="p-8 text-center text-muted-foreground">Loading requests...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Est. Cost</TableHead>
                  <TableHead>Status</TableHead>
                  {isManager && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests?.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>
                      <div className="font-medium flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {req.title}
                      </div>
                      <div className="text-xs text-muted-foreground capitalize">{req.category} • {format(new Date(req.createdAt), "MMM d")}</div>
                    </TableCell>
                    <TableCell className={`capitalize ${priorityColors[req.priority as keyof typeof priorityColors]}`}>{req.priority}</TableCell>
                    <TableCell>{req.requestedByName}</TableCell>
                    <TableCell className="font-mono">{req.estimatedCost ? `$${req.estimatedCost.toFixed(2)}` : 'TBD'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[req.status as keyof typeof statusColors] || ""}>
                        {req.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    {isManager && (
                      <TableCell className="text-right">
                        {req.status === "pending" ? (
                          <div className="flex justify-end gap-2">
                            <Button size="icon" variant="outline" className="h-8 w-8 text-green-600 border-green-200 hover:bg-green-50" onClick={() => handleAction(req.id, 'approve')} disabled={approvePR.isPending}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="outline" className="h-8 w-8 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleAction(req.id, 'reject')} disabled={rejectPR.isPending}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Resolved</span>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {(!requests || requests.length === 0) && (
                  <TableRow><TableCell colSpan={isManager ? 6 : 5} className="text-center py-8 text-muted-foreground">No purchase requests found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
