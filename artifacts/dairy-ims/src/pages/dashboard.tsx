import { useLocation } from "wouter";
import {
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetRecentActivity, getGetRecentActivityQueryKey,
  useGetPurchaseRequestStats, getGetPurchaseRequestStatsQueryKey,
  useGetMachineStatusSummary, getGetMachineStatusSummaryQueryKey,
  useListPurchaseRequests, getListPurchaseRequestsQueryKey,
  useListMaintenanceOrders, getListMaintenanceOrdersQueryKey,
  useListProductionRuns, getListProductionRunsQueryKey,
  useListMachines, getListMachinesQueryKey,
  useApprovePurchaseRequest, useRejectPurchaseRequest,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Factory, Package, Wrench, FileText, Activity,
  CheckCircle2, XCircle, Clock, ArrowRight, AlertTriangle,
  TrendingUp, Users, ChevronRight, Plus, ClipboardList,
  Gauge, ShieldCheck
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

// ─── Shared helpers ────────────────────────────────────────────────────────

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-red-100 text-red-700 border-red-200",
  high:   "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  low:    "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_COLORS: Record<string, string> = {
  pending:       "bg-amber-100 text-amber-700 border-amber-200",
  approved:      "bg-green-100 text-green-700 border-green-200",
  rejected:      "bg-red-100 text-red-700 border-red-200",
  ordered:       "bg-blue-100 text-blue-700 border-blue-200",
  received:      "bg-teal-100 text-teal-700 border-teal-200",
  open:          "bg-amber-100 text-amber-700 border-amber-200",
  in_progress:   "bg-blue-100 text-blue-700 border-blue-200",
  completed:     "bg-green-100 text-green-700 border-green-200",
  cancelled:     "bg-slate-100 text-slate-600 border-slate-200",
  operational:   "bg-green-100 text-green-700 border-green-200",
  under_maintenance: "bg-amber-100 text-amber-700 border-amber-200",
  out_of_service:"bg-red-100 text-red-700 border-red-200",
  idle:          "bg-slate-100 text-slate-600 border-slate-200",
  planned:       "bg-purple-100 text-purple-700 border-purple-200",
  failed:        "bg-red-100 text-red-700 border-red-200",
};

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] ?? "bg-slate-100 text-slate-600 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const cls = PRIORITY_COLORS[priority] ?? "bg-slate-100 text-slate-600 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls}`}>
      {priority}
    </span>
  );
}

function KpiCard({
  title, value, icon: Icon, iconClass, sub, alert
}: {
  title: string; value: React.ReactNode; icon: React.ElementType;
  iconClass?: string; sub?: string; alert?: boolean;
}) {
  return (
    <Card className={alert ? "border-amber-300 bg-amber-50" : ""}>
      <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${iconClass ?? "text-muted-foreground"}`} />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold font-mono ${alert ? "text-amber-700" : ""}`}>{value}</div>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

// ─── Process Flow Component ────────────────────────────────────────────────

function ProcessFlowStep({
  label, count, color, active
}: { label: string; count: number; color: string; active?: boolean }) {
  return (
    <div className={`flex flex-col items-center ${active ? "opacity-100" : "opacity-60"}`}>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold font-mono ${color} ${active ? "ring-2 ring-offset-2 ring-primary" : ""}`}>
        {count}
      </div>
      <span className="text-xs text-muted-foreground mt-1.5 text-center leading-tight">{label}</span>
    </div>
  );
}

function PRProcessFlow({ stats }: { stats: { pending: number; approved: number; rejected: number; ordered: number; received: number } }) {
  const steps = [
    { label: "Raised", count: stats.pending + stats.approved + stats.rejected + stats.ordered + stats.received, color: "bg-slate-100 text-slate-700" },
    { label: "Pending", count: stats.pending, color: "bg-amber-100 text-amber-700", active: true },
    { label: "Approved", count: stats.approved, color: "bg-green-100 text-green-700" },
    { label: "Ordered", count: stats.ordered, color: "bg-blue-100 text-blue-700" },
    { label: "Received", count: stats.received, color: "bg-teal-100 text-teal-700" },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {steps.map((step, i) => (
        <div key={step.label} className="flex items-center gap-2">
          <ProcessFlowStep {...step} />
          {i < steps.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />}
        </div>
      ))}
      <div className="ml-4 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-red-400"></div>
        <span className="text-xs text-muted-foreground">{stats.rejected} Rejected</span>
      </div>
    </div>
  );
}

// ─── Manager Dashboard ─────────────────────────────────────────────────────

function ManagerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: prStats, isLoading: loadingPRStats } = useGetPurchaseRequestStats({ query: { queryKey: getGetPurchaseRequestStatsQueryKey() } });
  const { data: machineStats } = useGetMachineStatusSummary({ query: { queryKey: getGetMachineStatusSummaryQueryKey() } });
  const { data: allPRs } = useListPurchaseRequests({ query: { queryKey: getListPurchaseRequestsQueryKey() } });
  const { data: maintenanceOrders } = useListMaintenanceOrders({ query: { queryKey: getListMaintenanceOrdersQueryKey() } });
  const { data: activities } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() } });

  const approve = useApprovePurchaseRequest();
  const reject = useRejectPurchaseRequest();

  const pendingPRs = (allPRs ?? []).filter(pr => pr.status === "pending");
  const urgentMaintenance = (maintenanceOrders ?? [])
    .filter(o => o.priority === "urgent" || o.priority === "high")
    .filter(o => o.status === "open" || o.status === "in_progress")
    .slice(0, 4);

  const CHART_COLORS = ["#3b82f6", "#f59e0b", "#ef4444", "#64748b"];
  const machineChartData = (machineStats ?? []).map(s => ({
    name: s.status.replace(/_/g, " "),
    value: s.count,
  }));

  const prBarData = prStats ? [
    { name: "Pending", value: prStats.pending, fill: "#f59e0b" },
    { name: "Approved", value: prStats.approved, fill: "#22c55e" },
    { name: "Rejected", value: prStats.rejected, fill: "#ef4444" },
    { name: "Ordered", value: prStats.ordered, fill: "#3b82f6" },
    { name: "Received", value: prStats.received, fill: "#14b8a6" },
  ] : [];

  function handleApprove(id: number) {
    approve.mutate({ id, data: {} }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseRequestsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPurchaseRequestStatsQueryKey() });
        toast({ title: "Approved", description: "Purchase request approved." });
      }
    });
  }

  function handleReject(id: number) {
    reject.mutate({ id, data: {} }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseRequestsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPurchaseRequestStatsQueryKey() });
        toast({ title: "Rejected", description: "Purchase request rejected.", variant: "destructive" });
      }
    });
  }

  return (
    <div className="space-y-6" data-testid="manager-dashboard">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">Manager View</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user?.fullName?.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {" — "}{pendingPRs.length > 0
              ? <span className="text-amber-600 font-medium">{pendingPRs.length} purchase request{pendingPRs.length !== 1 ? "s" : ""} awaiting your approval</span>
              : <span className="text-green-600 font-medium">No pending approvals</span>}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setLocation("/purchase-requests")}>
          View All Requests <ChevronRight className="ml-1 h-3.5 w-3.5" />
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {loadingSummary ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
        ) : (
          <>
            <KpiCard title="Machines Operational" value={`${summary?.operationalMachines ?? 0}/${summary?.totalMachines ?? 0}`} icon={Factory} iconClass="text-blue-500" sub={`${summary?.totalMachines ? Math.round(((summary.operationalMachines ?? 0) / summary.totalMachines) * 100) : 0}% availability`} />
            <KpiCard title="Pending Approvals" value={summary?.pendingPurchaseRequests ?? 0} icon={FileText} iconClass="text-amber-500" sub="Purchase requests" alert={(summary?.pendingPurchaseRequests ?? 0) > 0} />
            <KpiCard title="Open Maintenance" value={summary?.openMaintenanceOrders ?? 0} icon={Wrench} iconClass="text-red-500" sub="Work orders active" />
            <KpiCard title="Low Stock Items" value={summary?.lowStockItems ?? 0} icon={Package} iconClass="text-orange-500" sub={`of ${summary?.totalInventoryItems ?? 0} total items`} alert={(summary?.lowStockItems ?? 0) > 0} />
          </>
        )}
      </div>

      {/* PR Process Flow */}
      {!loadingPRStats && prStats && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              Purchase Request Pipeline
            </CardTitle>
            <CardDescription>End-to-end lifecycle of all purchase requests</CardDescription>
          </CardHeader>
          <CardContent>
            <PRProcessFlow stats={prStats} />
          </CardContent>
        </Card>
      )}

      {/* Pending Approvals Queue */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                Awaiting Your Approval
                {pendingPRs.length > 0 && (
                  <span className="ml-1 bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full border border-amber-200">
                    {pendingPRs.length}
                  </span>
                )}
              </CardTitle>
              <CardDescription>Act directly from here — approve or reject requests</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/purchase-requests")}>
              See all <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {pendingPRs.length === 0 ? (
            <div className="flex items-center gap-3 py-6 text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
              <div>
                <p className="font-medium text-foreground">All clear</p>
                <p className="text-sm">No purchase requests waiting for approval.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y">
              {pendingPRs.slice(0, 5).map(pr => (
                <div key={pr.id} className="py-3 flex items-center gap-3" data-testid={`pr-row-${pr.id}`}>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{pr.title}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-muted-foreground">by {pr.requestedByName ?? "Unknown"}</span>
                      <PriorityBadge priority={pr.priority} />
                      <span className="text-xs text-muted-foreground capitalize">{pr.category}</span>
                      {pr.estimatedCost != null && (
                        <span className="text-xs text-muted-foreground font-mono">£{Number(pr.estimatedCost).toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-200 hover:bg-green-50 h-7 px-2.5 text-xs"
                      onClick={() => handleApprove(pr.id)}
                      disabled={approve.isPending}
                      data-testid={`btn-approve-${pr.id}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-50 h-7 px-2.5 text-xs"
                      onClick={() => handleReject(pr.id)}
                      disabled={reject.isPending}
                      data-testid={`btn-reject-${pr.id}`}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
              {pendingPRs.length > 5 && (
                <div className="pt-3">
                  <Button variant="link" size="sm" className="px-0 text-xs" onClick={() => setLocation("/purchase-requests")}>
                    +{pendingPRs.length - 5} more pending requests
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts + Maintenance Alerts */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* PR Bar Chart */}
        <Card className="col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Request Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prBarData} barSize={28}>
                  <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                    {prBarData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Machine Status Donut */}
        <Card className="col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Machine Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={machineChartData} cx="50%" cy="45%" innerRadius={50} outerRadius={70} paddingAngle={3} dataKey="value" nameKey="name">
                    {machineChartData.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Urgent Maintenance + Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              Priority Maintenance
            </CardTitle>
            <CardDescription>Urgent and high priority open work orders</CardDescription>
          </CardHeader>
          <CardContent>
            {urgentMaintenance.length === 0 ? (
              <div className="flex items-center gap-3 py-4 text-muted-foreground">
                <CheckCircle2 className="h-6 w-6 text-green-400" />
                <p className="text-sm">No urgent maintenance orders.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {urgentMaintenance.map(order => (
                  <div key={order.id} className="flex items-start gap-3 p-2 rounded-md bg-muted/40" data-testid={`maintenance-row-${order.id}`}>
                    <Wrench className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{order.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{order.machineName}</span>
                        <PriorityBadge priority={order.priority} />
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  </div>
                ))}
                <Button variant="link" size="sm" className="px-0 text-xs" onClick={() => setLocation("/maintenance")}>
                  View all maintenance orders <ChevronRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest updates across the plant</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(activities ?? []).slice(0, 5).map((item) => (
                <div key={`${item.type}-${item.id}`} className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{item.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {item.userName && <span className="text-xs text-muted-foreground">{item.userName}</span>}
                      {item.status && <StatusBadge status={item.status} />}
                      <span className="text-xs text-muted-foreground ml-auto shrink-0">
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {(!activities || activities.length === 0) && (
                <p className="text-sm text-muted-foreground py-2">No recent activity.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Engineer Dashboard ────────────────────────────────────────────────────

function EngineerDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: summary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: allPRs } = useListPurchaseRequests({ query: { queryKey: getListPurchaseRequestsQueryKey() } });
  const { data: maintenanceOrders } = useListMaintenanceOrders({ query: { queryKey: getListMaintenanceOrdersQueryKey() } });
  const { data: productionRuns } = useListProductionRuns({ query: { queryKey: getListProductionRunsQueryKey() } });
  const { data: machines } = useListMachines({ query: { queryKey: getListMachinesQueryKey() } });

  const myPRs = (allPRs ?? []).filter(pr => pr.requestedById === user?.id);
  const myMaintenance = (maintenanceOrders ?? []).filter(o => o.reportedById === user?.id || o.assignedToId === user?.id);
  const activeRuns = (productionRuns ?? []).filter(r => r.status === "in_progress" || r.status === "planned");
  const operationalMachines = (machines ?? []).filter(m => m.status === "operational");

  // My PR status breakdown
  const myPRCounts = {
    pending: myPRs.filter(p => p.status === "pending").length,
    approved: myPRs.filter(p => p.status === "approved").length,
    rejected: myPRs.filter(p => p.status === "rejected").length,
    ordered:  myPRs.filter(p => p.status === "ordered").length,
    received: myPRs.filter(p => p.status === "received").length,
  };

  const quickActions = [
    { label: "Raise Purchase Request", icon: Plus, href: "/purchase-requests", color: "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100" },
    { label: "Log Maintenance Order", icon: Wrench, href: "/maintenance", color: "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100" },
    { label: "Log Production Run", icon: Activity, href: "/production", color: "bg-green-50 border-green-200 text-green-700 hover:bg-green-100" },
    { label: "Check Inventory", icon: Package, href: "/inventory", color: "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100" },
  ];

  return (
    <div className="space-y-6" data-testid="engineer-dashboard">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Gauge className="h-5 w-5 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">Engineer View</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {user?.fullName?.split(" ")[0]}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {" — "}
            {activeRuns.length > 0
              ? <span className="text-blue-600 font-medium">{activeRuns.length} production run{activeRuns.length !== 1 ? "s" : ""} active</span>
              : <span className="text-green-600 font-medium">No active production runs</span>}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Quick Actions</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <button
                key={action.href}
                onClick={() => setLocation(action.href)}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-colors cursor-pointer ${action.color}`}
                data-testid={`quick-action-${action.href.replace("/", "")}`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-medium text-center leading-snug">{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title="My Raised Requests" value={myPRs.length} icon={FileText} iconClass="text-blue-500" sub={`${myPRCounts.pending} pending approval`} alert={myPRCounts.pending > 0} />
        <KpiCard title="My Maintenance" value={myMaintenance.length} icon={Wrench} iconClass="text-amber-500" sub={`${myMaintenance.filter(o => o.status === "open").length} open`} />
        <KpiCard title="Active Runs" value={activeRuns.length} icon={Activity} iconClass="text-green-500" sub="Production in progress" />
        <KpiCard title="Operational Machines" value={operationalMachines.length} icon={Factory} iconClass="text-primary" sub={`of ${machines?.length ?? 0} total`} />
      </div>

      {/* My PR Lifecycle */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            My Purchase Request Lifecycle
          </CardTitle>
          <CardDescription>Track the status of requests you have raised</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {myPRs.length === 0 ? (
            <div className="flex items-center gap-3 py-4 text-muted-foreground">
              <FileText className="h-7 w-7" />
              <div>
                <p className="font-medium text-foreground">No requests yet</p>
                <p className="text-sm">Raise a purchase request to start tracking it here.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Flow indicator */}
              <div className="flex items-center gap-2 flex-wrap pb-3 border-b">
                {[
                  { label: "Raised", count: myPRs.length, color: "bg-slate-100 text-slate-700" },
                  { label: "Pending", count: myPRCounts.pending, color: "bg-amber-100 text-amber-700", active: myPRCounts.pending > 0 },
                  { label: "Approved", count: myPRCounts.approved, color: "bg-green-100 text-green-700" },
                  { label: "Ordered", count: myPRCounts.ordered, color: "bg-blue-100 text-blue-700" },
                  { label: "Received", count: myPRCounts.received, color: "bg-teal-100 text-teal-700" },
                ].map((step, i, arr) => (
                  <div key={step.label} className="flex items-center gap-2">
                    <ProcessFlowStep {...step} />
                    {i < arr.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />}
                  </div>
                ))}
                {myPRCounts.rejected > 0 && (
                  <div className="ml-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-400"></div>
                    <span className="text-xs text-muted-foreground">{myPRCounts.rejected} Rejected</span>
                  </div>
                )}
              </div>

              {/* Recent PRs */}
              <div className="divide-y">
                {myPRs.slice(0, 5).map(pr => (
                  <div key={pr.id} className="py-2.5 flex items-center gap-3" data-testid={`my-pr-row-${pr.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{pr.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StatusBadge status={pr.status} />
                        <PriorityBadge priority={pr.priority} />
                        <span className="text-xs text-muted-foreground ml-auto">
                          {format(new Date(pr.createdAt), "d MMM")}
                        </span>
                      </div>
                    </div>
                    {pr.status === "approved" && (
                      <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                    )}
                    {pr.status === "rejected" && (
                      <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
              <Button variant="link" size="sm" className="px-0 text-xs" onClick={() => setLocation("/purchase-requests")}>
                View all my requests <ChevronRight className="ml-1 h-3 w-3" />
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Maintenance + Production side by side */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-500" />
                My Maintenance Orders
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setLocation("/maintenance")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {myMaintenance.length === 0 ? (
              <p className="text-sm text-muted-foreground py-3">No maintenance orders assigned to you.</p>
            ) : (
              <div className="divide-y">
                {myMaintenance.slice(0, 4).map(order => (
                  <div key={order.id} className="py-2.5" data-testid={`my-maintenance-${order.id}`}>
                    <p className="text-sm font-medium truncate">{order.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{order.machineName}</span>
                      <StatusBadge status={order.status} />
                      <PriorityBadge priority={order.priority} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                Active Production Runs
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setLocation("/production")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {activeRuns.length === 0 ? (
              <p className="text-sm text-muted-foreground py-3">No active production runs at the moment.</p>
            ) : (
              <div className="divide-y">
                {activeRuns.slice(0, 4).map(run => (
                  <div key={run.id} className="py-2.5" data-testid={`active-run-${run.id}`}>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate flex-1">{run.product}</p>
                      <StatusBadge status={run.status} />
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono text-muted-foreground">{run.batchNumber}</span>
                      {run.machineName && <span className="text-xs text-muted-foreground">· {run.machineName}</span>}
                      {run.plannedQuantity != null && (
                        <span className="text-xs text-muted-foreground ml-auto">
                          Target: {run.plannedQuantity} {run.unit ?? ""}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Root Dashboard (role switch) ──────────────────────────────────────────

export default function Dashboard() {
  const { isManager, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-2/3 rounded-lg" />
        <div className="grid gap-4 grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
        <Skeleton className="h-48 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  return isManager ? <ManagerDashboard /> : <EngineerDashboard />;
}
