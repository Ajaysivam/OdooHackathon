"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { StageProgress } from "@/components/plm/stage-progress";
import { AuditTimeline } from "@/components/plm/audit-timeline";
import { DataTable } from "@/components/plm/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Package,
  Layers,
  FileText,
  Clock,
  Plus,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { AnimatedCard } from "@/components/plm/animated-card";
import { CountUpComponent } from "@/components/plm/count-up";
import { motion } from "framer-motion";

interface DashboardData {
  stats: {
    activeProducts: number;
    activeBoms: number;
    openEcos: number;
    pendingApprovals: number;
  };
  recentEcos: Array<{
    id: string;
    title: string;
    productName: string;
    stage: string;
    createdBy: string;
    effectiveDate: string;
  }>;
  approvalQueue: Array<{
    id: string;
    title: string;
    productName: string;
    stage: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    user: string;
    timestamp: string;
    details: string;
  }>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Dashboard" breadcrumbs={[{ label: "Dashboard" }]} />
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Active Products",
      value: data?.stats.activeProducts || 0,
      icon: Package,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      label: "Active BoMs",
      value: data?.stats.activeBoms || 0,
      icon: Layers,
      color: "text-info",
      bgColor: "bg-info/10",
    },
    {
      label: "Open ECOs",
      value: data?.stats.openEcos || 0,
      icon: FileText,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      label: "Pending Approvals",
      value: data?.stats.pendingApprovals || 0,
      icon: Clock,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
  ];

  return (
    <div className="flex flex-col">
      <Header
        title="Dashboard"
        breadcrumbs={[{ label: "Dashboard" }]}
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <AnimatedCard key={stat.label} delay={i * 0.1}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground opacity-70">
                      {stat.label}
                    </p>
                    <p className="mt-2 text-3xl font-black text-foreground tracking-tight">
                      <CountUpComponent end={stat.value} />
                    </p>
                  </div>
                  <motion.div
                    whileHover={{ rotate: 15, scale: 1.1 }}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stat.bgColor} shadow-inner`}
                  >
                    <stat.icon className={`h-6 w-6 ${stat.color}`} />
                  </motion.div>
                </div>
              </CardContent>
            </AnimatedCard>
          ))}
        </div>

        {/* Workflow Visualization */}
        <AnimatedCard delay={0.4} className="overflow-hidden">
          <CardHeader className="border-b border-border/50 bg-muted/20">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">ECO Lifecycle Workflow</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <div className="flex items-center justify-center">
              <StageProgress currentStage="Done" showFullLifecycle />
            </div>
          </CardContent>
        </AnimatedCard>

        {/* Quick Actions */}
        <div className="grid gap-4 md:grid-cols-4">
          <Button
            variant="outline"
            className="h-auto flex-col gap-2 py-4 border-border"
            onClick={() => router.push("/products?action=create")}
          >
            <Plus className="h-5 w-5" />
            <span>Create Product</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex-col gap-2 py-4 border-border"
            onClick={() => router.push("/bom?action=create")}
          >
            <Plus className="h-5 w-5" />
            <span>Create BoM</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex-col gap-2 py-4 border-border"
            onClick={() => router.push("/eco/create")}
          >
            <Plus className="h-5 w-5" />
            <span>Create ECO</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex-col gap-2 py-4 border-border"
            onClick={() => router.push("/reports")}
          >
            <ArrowRight className="h-5 w-5" />
            <span>View Reports</span>
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent ECOs */}
          <div className="lg:col-span-2">
            <Card className="border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent ECOs</CardTitle>
                  <CardDescription>
                    Latest Engineering Change Orders
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/eco")}
                >
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  columns={[
                    { key: "title", header: "Title" },
                    { key: "productName", header: "Product" },
                    {
                      key: "stage",
                      header: "Stage",
                      render: (row) => (
                        <StatusBadge status={row.stage as "New" | "Approval" | "Done"} />
                      ),
                    },
                    { key: "createdBy", header: "Created By" },
                    { key: "effectiveDate", header: "Effective Date" },
                  ]}
                  data={data?.recentEcos || []}
                  onRowClick={(row) => router.push(`/eco/${row.id}`)}
                  className="border-0 rounded-none"
                />
              </CardContent>
            </Card>
          </div>

          {/* Approval Queue */}
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Approval Queue</CardTitle>
              <CardDescription>ECOs awaiting approval</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(!data?.approvalQueue || data.approvalQueue.length === 0) ? (
                <p className="text-sm text-muted-foreground">
                  No pending approvals
                </p>
              ) : (
                data.approvalQueue.map((eco) => (
                  <div
                    key={eco.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-3 cursor-pointer hover:bg-secondary transition-colors"
                    onClick={() => router.push(`/eco/${eco.id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {eco.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {eco.productName}
                      </p>
                    </div>
                    <StatusBadge status="Approval" />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Timeline */}
        <AnimatedCard delay={0.6}>
          <CardHeader className="border-b border-border/50 bg-muted/20">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.1,
                  },
                },
              }}
            >
              <AuditTimeline entries={data?.recentActivity || []} />
            </motion.div>
          </CardContent>
        </AnimatedCard>

      </div>
    </div>
  );
}
