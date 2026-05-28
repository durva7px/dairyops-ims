import { 
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetRecentActivity, getGetRecentActivityQueryKey,
  useGetPurchaseRequestStats, getGetPurchaseRequestStatsQueryKey,
  useGetMachineStatusSummary, getGetMachineStatusSummaryQueryKey 
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Factory, Package, Wrench, FileText, Activity } from "lucide-react";
import { format } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { PieChart, Pie, Cell } from "recharts";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() }});
  const { data: activities, isLoading: isLoadingActivity } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() }});
  const { data: prStats, isLoading: isLoadingPRStats } = useGetPurchaseRequestStats({ query: { queryKey: getGetPurchaseRequestStatsQueryKey() }});
  const { data: machineStats, isLoading: isLoadingMachineStats } = useGetMachineStatusSummary({ query: { queryKey: getGetMachineStatusSummaryQueryKey() }});

  if (isLoadingSummary || isLoadingActivity || isLoadingPRStats || isLoadingMachineStats) {
    return <div className="p-8">Loading dashboard metrics...</div>;
  }

  const statCards = [
    { title: "Operational Machines", value: `${summary?.operationalMachines}/${summary?.totalMachines}`, icon: Factory, color: "text-blue-500" },
    { title: "Pending PRs", value: summary?.pendingPurchaseRequests || 0, icon: FileText, color: "text-amber-500" },
    { title: "Open Maintenance", value: summary?.openMaintenanceOrders || 0, icon: Wrench, color: "text-red-500" },
    { title: "Low Stock Items", value: summary?.lowStockItems || 0, icon: Package, color: "text-orange-500" },
    { title: "Active Production", value: summary?.activeProductionRuns || 0, icon: Activity, color: "text-green-500" },
  ];

  const prData = prStats ? [
    { name: 'Pending', value: prStats.pending },
    { name: 'Approved', value: prStats.approved },
    { name: 'Rejected', value: prStats.rejected },
    { name: 'Ordered', value: prStats.ordered },
    { name: 'Received', value: prStats.received }
  ] : [];

  const MACHINE_COLORS = {
    operational: 'hsl(var(--chart-1))',
    under_maintenance: 'hsl(var(--chart-3))',
    out_of_service: 'hsl(var(--destructive))',
    idle: 'hsl(var(--chart-4))'
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of plant operations and active requests.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Purchase Requests</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prData}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Machine Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={machineStats || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                    nameKey="status"
                  >
                    {machineStats?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={MACHINE_COLORS[entry.status as keyof typeof MACHINE_COLORS] || '#8884d8'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest updates across all departments.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {activities?.map((activity) => (
              <div key={activity.id} className="flex items-center">
                <div className="ml-4 space-y-1">
                  <p className="text-sm font-medium leading-none">{activity.title}</p>
                  <p className="text-sm text-muted-foreground">{activity.description}</p>
                </div>
                <div className="ml-auto font-medium text-xs text-muted-foreground">
                  {format(new Date(activity.createdAt), "MMM d, h:mm a")}
                </div>
              </div>
            ))}
            {(!activities || activities.length === 0) && (
              <div className="text-sm text-muted-foreground">No recent activity.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
