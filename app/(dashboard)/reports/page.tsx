"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { TanStackTable } from "@/components/plm/tanstack-table";
import { MetricCard } from "@/components/plm/metric-card";
import { ActivityAreaChart, EcoStageBarChart, DistributionPieChart } from "@/components/plm/analytics-charts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { 
  FileText, 
  History, 
  Layers, 
  Archive, 
  Grid3X3, 
  Eye, 
  Download, 
  Box,
  ClipboardCheck,
  TrendingUp,
  Loader2,
  Plus,
  Minus,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ColumnDef } from "@tanstack/react-table";

interface Product {
  id: string;
  name: string;
  currentVersion: string;
  status: string;
  updatedAt: string;
  createdAt: string;
}

interface BOM {
  id: string;
  productId: string;
  productName: string;
  version: string;
  components: Array<{ id: string; componentProduct: string; quantity: number }>;
  operations: Array<{ id: string; name: string; time: number; workCenter: string }>;
  status: string;
  updatedAt: string;
}

interface ECO {
  id: string;
  title: string;
  type: string;
  productId: string;
  productName: string;
  stage: string;
  createdAt: string;
  productChanges?: {
    oldSalePrice: number;
    newSalePrice: number;
    oldCostPrice: number;
    newCostPrice: number;
  };
  componentChanges?: Array<{ componentName: string; oldQuantity: number; newQuantity: number }>;
  operationChanges?: Array<{ operationName: string; oldTime: number; newTime: number }>;
}

const REPORT_TYPES = [
  { id: "eco-report", title: "ECO Report", icon: FileText, color: "text-blue-500" },
  { id: "product-versions", title: "Versions", icon: History, color: "text-emerald-500" },
  { id: "bom-changes", title: "BoM Audit", icon: Layers, color: "text-amber-500" },
  { id: "archived-products", title: "Archives", icon: Archive, color: "text-slate-500" },
  { id: "product-bom-matrix", title: "BoM Matrix", icon: Grid3X3, color: "text-purple-500" },
];

export default function ReportsPage() {
  const router = useRouter();
  const [selectedReport, setSelectedReport] = useState<string>("eco-report");
  const [selectedEco, setSelectedEco] = useState<ECO | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [boms, setBoms] = useState<BOM[]>([]);
  const [ecos, setEcos] = useState<ECO[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [productsData, bomsData, ecosData] = await Promise.all([
        fetch("/api/products").then(r => r.json()),
        fetch("/api/bom").then(r => r.json()),
        fetch("/api/eco").then(r => r.json()),
      ]);
      setProducts(productsData);
      setBoms(bomsData);
      setEcos(ecosData);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- Analytical Computations ---
  
  const metrics = useMemo(() => {
    const active = products.filter(p => p.status === "Active").length;
    const pendingEcos = ecos.filter(e => e.stage === "Approval").length;
    const totalBoms = boms.length;
    
    return { active, pendingEcos, totalBoms };
  }, [products, ecos, boms]);

  const ecoStageData = useMemo(() => {
    const stages = ["New", "Approval", "Done", "Rejected"];
    return stages.map(stage => ({
      name: stage,
      value: ecos.filter(e => e.stage === stage).length
    }));
  }, [ecos]);

  const activityTrends = useMemo(() => {
    // Generate activity by date for last 7 days
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => ({
      name: date.split('-').slice(1).join('/'),
      value: ecos.filter(e => e.createdAt?.startsWith(date)).length + 
             products.filter(p => p.createdAt?.startsWith(date)).length
    }));
  }, [ecos, products]);

  const bomComplexity = useMemo(() => {
    // Distribute BoMs by component count ranges
    const ranges = [
      { name: "1-3 items", min: 0, max: 3 },
      { name: "4-6 items", min: 4, max: 6 },
      { name: "7+ items", min: 7, max: 999 }
    ];
    return ranges.map(range => ({
      name: range.name,
      value: boms.filter(b => b.components.length >= range.min && b.components.length <= range.max).length
    }));
  }, [boms]);

  // --- Column Definitions ---

  const ecoColumns: ColumnDef<ECO>[] = [
    { accessorKey: "title", header: "ECO Title", cell: ({ row }) => <span className="font-bold">{row.original.title}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <Badge variant={row.original.type === "Product" ? "default" : "secondary"}>{row.original.type}</Badge> },
    { accessorKey: "productName", header: "Product" },
    { accessorKey: "stage", header: "Stage", cell: ({ row }) => <StatusBadge status={row.original.stage as any} /> },
    {
      id: "actions",
      header: "Details",
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedEco(row.original)} className="h-8 rounded-lg hover:bg-primary/10">
          <Eye className="mr-2 h-3.5 w-3.5" /> View Changes
        </Button>
      ),
    },
  ];

  const productColumns: ColumnDef<Product>[] = [
    { accessorKey: "name", header: "Product", cell: ({ row }) => <span className="font-bold">{row.original.name}</span> },
    { accessorKey: "currentVersion", header: "Version", cell: ({ row }) => <Badge variant="outline" className="font-mono">v{row.original.currentVersion}</Badge> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status as any} /> },
    { accessorKey: "updatedAt", header: "Updated", cell: ({ row }) => <span className="text-xs text-muted-foreground">{new Date(row.original.updatedAt).toLocaleDateString()}</span> },
  ];

  const bomColumns: ColumnDef<BOM>[] = [
    { accessorKey: "productName", header: "Product", cell: ({ row }) => <span className="font-bold">{row.original.productName}</span> },
    { accessorKey: "version", header: "BoM Version", cell: ({ row }) => <Badge variant="outline" className="font-mono">v{row.original.version}</Badge> },
    { id: "details", header: "Complexity", cell: ({ row }) => <span className="text-xs">{row.original.components.length} Items | {row.original.operations.length} Steps</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status as any} /> },
  ];

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header title="Reports" breadcrumbs={[{ label: "Reports" }]} />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary/30" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen pb-12">
      <Header
        title="Engineering Analytics"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Reports & Insights" },
        ]}
      />

      <div className="flex-1 space-y-10 p-8 max-w-7xl mx-auto w-full">
        {/* Tier 1: Metrics */}
        <div className="grid gap-6 md:grid-cols-3">
          <MetricCard
            label="Active Products"
            value={metrics.active}
            icon={Box}
            trend={{ value: 12, isPositive: true }}
            chartData={[{value: 10}, {value: 15}, {value: 12}, {value: 18}, {value: 14}, {value: 20}]}
            chartColor="#10b981"
            delay={0.1}
          />
          <MetricCard
            label="Pending Approvals"
            value={metrics.pendingEcos}
            icon={ClipboardCheck}
            trend={{ value: 5, isPositive: false }}
            chartData={[{value: 5}, {value: 8}, {value: 4}, {value: 7}, {value: 9}, {value: 6}]}
            chartColor="#f59e0b"
            delay={0.2}
          />
          <MetricCard
            label="Manufacturing BoMs"
            value={metrics.totalBoms}
            icon={Layers}
            trend={{ value: 8, isPositive: true }}
            chartData={[{value: 30}, {value: 32}, {value: 35}, {value: 33}, {value: 38}, {value: 42}]}
            chartColor="#3b82f6"
            delay={0.3}
          />
        </div>

        {/* Tier 2: Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <ActivityAreaChart 
            title="Engineering Velocity" 
            description="Combined ECO & Product activities over time"
            data={activityTrends} 
          />
          <div className="grid gap-6 md:grid-cols-2">
            <EcoStageBarChart 
              title="ECO Pipeline" 
              description="Distribution of ECOs by current stage"
              data={ecoStageData} 
              height={300}
            />
            <DistributionPieChart 
              title="BoM Complexity" 
              description="Density of components per assembly"
              data={bomComplexity} 
              height={300}
            />
          </div>
        </div>

        {/* Tier 3: Detailed Reports List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-primary flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Comprehensive Reports
            </h2>
            <Button variant="outline" size="sm" className="rounded-xl border-white/10 hover:bg-white/5">
              <Download className="mr-2 h-4 w-4" /> Export All Data
            </Button>
          </div>

          <div className="flex flex-wrap gap-3">
            {REPORT_TYPES.map((type) => (
              <Button
                key={type.id}
                variant={selectedReport === type.id ? "default" : "outline"}
                onClick={() => setSelectedReport(type.id)}
                className={cn(
                  "h-12 px-6 rounded-2xl transition-all duration-300 font-bold",
                  selectedReport === type.id 
                    ? "shadow-[0_10px_20px_rgba(var(--primary-rgb),0.2)]" 
                    : "border-white/5 bg-white/3 hover:bg-white/5"
                )}
              >
                <type.icon className={cn("mr-2 h-4 w-4", selectedReport !== type.id && type.color)} />
                {type.title}
              </Button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedReport}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="premium-shadow overflow-hidden rounded-[32px] border border-white/5 bg-card/30 backdrop-blur-xl">
                <CardHeader className="border-b border-white/5 pb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-black">
                        {REPORT_TYPES.find(t => t.id === selectedReport)?.title}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Detailed breakdown of historical and active data
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                      {selectedReport === "eco-report" ? ecos.length : 
                       selectedReport === "product-versions" ? products.length :
                       boms.length} Records
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {selectedReport === "eco-report" && (
                     <TanStackTable columns={ecoColumns} data={ecos} />
                  )}
                  {selectedReport === "product-versions" && (
                     <TanStackTable columns={productColumns} data={products} />
                  )}
                  {selectedReport === "bom-changes" && (
                     <TanStackTable columns={bomColumns} data={boms} />
                  )}
                  {selectedReport === "archived-products" && (
                     <TanStackTable columns={productColumns} data={products.filter(p => p.status === "Archived")} />
                  )}
                  {selectedReport === "product-bom-matrix" && (
                    <div className="p-8 text-center text-muted-foreground/50 italic text-sm">
                      Matrix view is being optimized for complex assemblies...
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ECO Changes Dialog (Preserved functionality) */}
      <Dialog open={!!selectedEco} onOpenChange={() => setSelectedEco(null)}>
        <DialogContent className="glass border-white/10 max-w-2xl rounded-[32px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tight">{selectedEco?.title}</DialogTitle>
            <DialogDescription className="text-xs uppercase tracking-widest font-bold text-primary/60">
              Change Log Reflection
            </DialogDescription>
          </DialogHeader>
          
          {selectedEco && (
            <div className="space-y-8 mt-4">
              <div className="flex items-center gap-4">
                <Badge className="bg-primary/20 text-primary border-primary/30 uppercase text-[10px] font-black">{selectedEco.type}</Badge>
                <StatusBadge status={selectedEco.stage as any} />
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5 ml-auto">
                   <Box className="h-3.5 w-3.5" /> {selectedEco.productName}
                </span>
              </div>

              {selectedEco.type === "Product" && selectedEco.productChanges && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 bg-white/3 rounded-2xl border border-white/5">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Sale Price Reflection</p>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-black opacity-30">${selectedEco.productChanges.oldSalePrice.toFixed(2)}</span>
                      <ChevronRight className="h-4 w-4 text-primary" />
                      <span className="text-xl font-black text-success">${selectedEco.productChanges.newSalePrice.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="p-5 bg-white/3 rounded-2xl border border-white/5">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Cost Price Reflection</p>
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-black opacity-30">${selectedEco.productChanges.oldCostPrice.toFixed(2)}</span>
                      <ChevronRight className="h-4 w-4 text-primary" />
                      <span className="text-xl font-black text-amber-500">${selectedEco.productChanges.newCostPrice.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              {selectedEco.type === "BoM" && selectedEco.componentChanges && (
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Component Dynamics</h4>
                  <div className="space-y-2">
                    {selectedEco.componentChanges.map((change, index) => {
                      const diff = change.newQuantity - change.oldQuantity;
                      return (
                        <div key={index} className="flex items-center justify-between p-4 bg-white/3 rounded-xl border border-white/5 hover:bg-white/5 transition-colors">
                          <span className="text-sm font-bold">{change.componentName}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono opacity-40">{change.oldQuantity}</span>
                            <ChevronRight className="h-3 w-3 text-primary" />
                            <span className="text-sm font-black">{change.newQuantity}</span>
                            {diff !== 0 && (
                              <Badge className={cn(
                                "text-[10px] font-black rounded-md",
                                diff > 0 ? "bg-success/20 text-success border-success/30" : "bg-destructive/20 text-destructive border-destructive/30"
                              )}>
                                {diff > 0 ? <Plus className="h-3 w-3 mr-1" /> : <Minus className="h-3 w-3 mr-1" />}
                                {Math.abs(diff)}
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
