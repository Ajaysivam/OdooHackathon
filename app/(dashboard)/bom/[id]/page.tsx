"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { ReadOnlyBanner } from "@/components/plm/read-only-banner";
import { AuditTimeline } from "@/components/plm/audit-timeline";
import { DataTable } from "@/components/plm/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Edit, Clock, Layers, GitCompare } from "lucide-react";
import { BomDiffViewer } from "@/components/plm/bom-diff-viewer";

interface BomComponent {
  id: string;
  componentProduct: string;
  quantity: number;
}

interface BomOperation {
  id: string;
  name: string;
  time: number;
  workCenter: string;
}

interface BillOfMaterials {
  id: string;
  productId: string;
  productName: string;
  version: string;
  components: BomComponent[];
  operations: BomOperation[];
  status: 'Active' | 'Archived';
  createdAt: string;
  updatedAt: string;
  allVersions?: Array<{ id: string; version: string; status: string }>;
  activeVersion?: {
    id: string;
    version: string;
    components: Array<{ componentProduct: string; quantity: number }>;
    operations: Array<{ name: string; time: number; workCenter: string }>;
  };
  error?: string;
}

export default function BomDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [bom, setBom] = useState<BillOfMaterials | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; user: string; timestamp: string; details: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [bomRes, logsRes] = await Promise.all([
          fetch(`/api/bom/${id}`),
          fetch(`/api/audit-logs?bomId=${id}`)
        ]);
        
        const bomData = await bomRes.json();
        const logsData = await logsRes.json();
        
        setBom(bomData);
        setAuditLogs(logsData);
      } catch (error) {
        console.error("Failed to fetch BoM details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Loading..." breadcrumbs={[{ label: "Bills of Materials", href: "/bom" }, { label: "Loading..." }]} />
        <div className="flex-1 flex items-center justify-center p-12">
          <p className="text-muted-foreground">Loading BOM details...</p>
        </div>
      </div>
    );
  }

  if (!bom || bom.error) {
    return (
      <div className="flex flex-col">
        <Header title="BoM Not Found" breadcrumbs={[{ label: "Bills of Materials", href: "/bom" }, { label: "Not Found" }]} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Bill of Materials not found</p>
        </div>
      </div>
    );
  }

  const totalOperationTime = bom.operations.reduce((acc, op) => acc + op.time, 0);

  return (
    <div className="flex flex-col">
      <Header
        title={`${bom.productName} - BoM`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Bills of Materials", href: "/bom" },
          { label: `${bom.productName} v${bom.version}` },
        ]}
      />

      <div className="flex-1 space-y-6 p-6">
        {bom.status === "Archived" && (
          <ReadOnlyBanner message="This Bill of Materials is archived and cannot be modified." />
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-foreground">{bom.productName}</h1>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono h-6">v{bom.version}</Badge>
              {bom.allVersions && bom.allVersions.length > 1 && (
                <div className="flex items-center gap-1 border border-border rounded-md px-1 bg-secondary/20">
                  <span className="text-[10px] text-muted-foreground font-semibold px-1">Other:</span>
                  {bom.allVersions
                    .filter(v => v.id !== id)
                    .slice(0, 3)
                    .map(v => (
                      <Badge 
                        key={v.id} 
                        variant="secondary" 
                        className="h-5 px-1.5 text-[10px] cursor-pointer hover:bg-secondary transition-colors"
                        onClick={() => router.push(`/bom/${v.id}`)}
                      >
                        v{v.version}
                      </Badge>
                    ))}
                </div>
              )}
            </div>
            <StatusBadge status={bom.status} />
          </div>
          {bom.status === "Active" ? (
            <Button onClick={() => router.push(`/eco/create?bomId=${bom.id}`)}>
              <Edit className="mr-2 h-4 w-4" />
              Create ECO
            </Button>
          ) : (
            bom.activeVersion && (
              <Button variant="outline" onClick={() => setIsCompareOpen(true)}>
                <GitCompare className="mr-2 h-4 w-4" />
                Compare with Active
              </Button>
            )
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-border bg-card">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-info/10">
                <Layers className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Components</p>
                <p className="text-2xl font-bold text-foreground">{bom.components.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10">
                <Clock className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Operations</p>
                <p className="text-2xl font-bold text-foreground">{bom.operations.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border bg-card">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-warning/10">
                <Clock className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Time</p>
                <p className="text-2xl font-bold text-foreground">{totalOperationTime} min</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="components" className="space-y-6">
          <TabsList className="bg-secondary">
            <TabsTrigger value="components">Components</TabsTrigger>
            <TabsTrigger value="operations">Operations</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
          </TabsList>

          <TabsContent value="components">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Components</CardTitle>
                <CardDescription>Parts and materials required for this product</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  columns={[
                    {
                      key: "componentProduct",
                      header: "Component",
                      render: (row: Record<string, unknown>) => (
                        <span className="font-medium text-foreground">{row.componentProduct as string}</span>
                      ),
                    },
                    {
                      key: "quantity",
                      header: "Quantity",
                      render: (row: Record<string, unknown>) => (
                        <Badge variant="secondary">{row.quantity as number}</Badge>
                      ),
                    },
                  ]}
                  data={bom.components.map(c => c as unknown as Record<string, unknown>)}
                  className="border-0 rounded-none"
                  emptyMessage="No components defined"
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="operations">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Operations</CardTitle>
                <CardDescription>Manufacturing steps and work centers</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  columns={[
                    {
                      key: "name",
                      header: "Operation Name",
                      render: (row: Record<string, unknown>) => (
                        <span className="font-medium text-foreground">{row.name as string}</span>
                      ),
                    },
                    {
                      key: "time",
                      header: "Time",
                      render: (row: Record<string, unknown>) => (
                        <span className="text-muted-foreground">{row.time as number} min</span>
                      ),
                    },
                    {
                      key: "workCenter",
                      header: "Work Center",
                      render: (row: Record<string, unknown>) => (
                        <Badge variant="outline">{row.workCenter as string}</Badge>
                      ),
                    },
                  ]}
                  data={bom.operations.map(o => o as unknown as Record<string, unknown>)}
                  className="border-0 rounded-none"
                  emptyMessage="No operations defined"
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Audit Log</CardTitle>
                <CardDescription>Change history for this Bill of Materials</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No audit entries</p>
                ) : (
                  <AuditTimeline entries={auditLogs} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isCompareOpen} onOpenChange={setIsCompareOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitCompare className="h-5 w-5" /> 
              Version Comparison: v{bom.version} vs v{bom.activeVersion?.version} (Latest)
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="pr-4 mt-4">
            <BomDiffViewer 
              oldComponents={bom.components}
              newComponents={bom.activeVersion?.components || []}
              oldOperations={bom.operations}
              newOperations={bom.activeVersion?.operations || []}
              oldVersionLabel={`v${bom.version}`}
              newVersionLabel={`v${bom.activeVersion?.version} (Active)`}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
