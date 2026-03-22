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
import { Edit, FileText, Download } from "lucide-react";

interface ProductVersion {
  id: string;
  productId: string;
  version: string;
  createdAt: string;
  status: 'Current' | 'Previous';
}

interface Product {
  id: string;
  name: string;
  currentVersion: string;
  salePrice: number;
  costPrice: number;
  status: 'Active' | 'Archived';
  createdAt: string;
  updatedAt: string;
  attachments: string[];
  versions: ProductVersion[];
}

interface AuditLogEntry {
  id: string;
  action: string;
  user: string;
  timestamp: string;
  details: string;
}

export default function ProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/products/${id}`).then(r => r.json()),
      fetch('/api/audit-logs').then(r => r.json()),
    ]).then(([productData, logsData]) => {
      setProduct(productData);
      setAuditLogs(logsData.filter((log: AuditLogEntry) =>
        log.details.toLowerCase().includes(productData?.name?.toLowerCase() || "")
      ));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Loading..." breadcrumbs={[{ label: "Products", href: "/products" }, { label: "Loading..." }]} />
        <div className="flex-1 flex items-center justify-center p-12">
          <p className="text-muted-foreground">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product || product.error) {
    return (
      <div className="flex flex-col">
        <Header title="Product Not Found" breadcrumbs={[{ label: "Products", href: "/products" }, { label: "Not Found" }]} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Product not found</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

  return (
    <div className="flex flex-col">
      <Header
        title={product.name}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Products", href: "/products" },
          { label: product.name },
        ]}
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Archived Banner */}
        {product.status === "Archived" && (
          <ReadOnlyBanner message="This product is archived and cannot be modified." />
        )}

        {/* Header with actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>
            <Badge variant="outline" className="font-mono">
              v{product.currentVersion}
            </Badge>
            <StatusBadge status={product.status} />
          </div>
          {product.status === "Active" && (
            <Button onClick={() => router.push(`/eco/create?productId=${product.id}`)}>
              <Edit className="mr-2 h-4 w-4" />
              Create ECO
            </Button>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-secondary">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="versions">Versions</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Product Information */}
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-lg">Product Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Product Name</span>
                    <span className="text-sm font-medium text-foreground">{product.name}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Current Version</span>
                    <Badge variant="outline" className="font-mono">v{product.currentVersion}</Badge>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <StatusBadge status={product.status} />
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Created Date</span>
                    <span className="text-sm font-medium text-foreground">{product.createdAt}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Last Updated</span>
                    <span className="text-sm font-medium text-foreground">{product.updatedAt}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Pricing */}
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-lg">Pricing</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Sale Price</span>
                    <span className="text-lg font-semibold text-success">{formatCurrency(product.salePrice)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted-foreground">Cost Price</span>
                    <span className="text-lg font-medium text-foreground">{formatCurrency(product.costPrice)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Margin</span>
                    <span className="text-lg font-semibold text-info">
                      {(((product.salePrice - product.costPrice) / product.salePrice) * 100).toFixed(1)}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Attachments */}
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Attachments</CardTitle>
                <CardDescription>Files associated with this product</CardDescription>
              </CardHeader>
              <CardContent>
                {product.attachments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No attachments</p>
                ) : (
                  <div className="space-y-2">
                    {product.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-3"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">{attachment}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Download className="h-4 w-4" />
                          <span className="sr-only">Download</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Versions Tab */}
          <TabsContent value="versions">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Version History</CardTitle>
                <CardDescription>All versions of this product</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  columns={[
                    {
                      key: "version",
                      header: "Version",
                      render: (row: ProductVersion) => (
                        <Badge variant="outline" className="font-mono">v{row.version}</Badge>
                      ),
                    },
                    {
                      key: "createdAt",
                      header: "Created Date",
                    },
                    {
                      key: "status",
                      header: "Status",
                      render: (row: ProductVersion) => <StatusBadge status={row.status} />,
                    },
                  ]}
                  data={product.versions || []}
                  className="border-0 rounded-none"
                  emptyMessage="No versions found"
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audit Log Tab */}
          <TabsContent value="audit">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-lg">Audit Log</CardTitle>
                <CardDescription>Change history for this product</CardDescription>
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
    </div>
  );
}
