"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { StageProgress } from "@/components/plm/stage-progress";
import { ComparisonRow } from "@/components/plm/comparison-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Save,
  Send,
  CheckCircle,
  XCircle,
  Play,
  Plus,
  Minus,
  Equal,
} from "lucide-react";
import { usePLM } from "@/lib/plm-context";

interface ProductChanges {
  oldSalePrice: number;
  newSalePrice: number;
  oldCostPrice: number;
  newCostPrice: number;
  addedAttachments: string[];
  removedAttachments: string[];
}

interface ComponentChange {
  componentName: string;
  oldQuantity: number;
  newQuantity: number;
}

interface OperationChange {
  operationName: string;
  oldTime: number;
  newTime: number;
  workCenter: string;
}

interface ECO {
  id: string;
  title: string;
  type: string;
  productId: string;
  productName: string;
  bomId?: string;
  bomVersion?: string;
  createdBy: string;
  effectiveDate: string;
  stage: "New" | "Approval" | "Done" | "Rejected";
  versionUpdate: boolean;
  createdAt: string;
  updatedAt: string;
  productChanges?: ProductChanges;
  componentChanges?: ComponentChange[];
  operationChanges?: OperationChange[];
  submissionComment?: string;
  rejectionComment?: string;
  error?: string;
}

interface Product {
  id: string;
  name: string;
  currentVersion: string;
  attachments: string[];
}

interface BOM {
  id: string;
  version: string;
  components: Array<{ componentProduct: string; quantity: number }>;
}

export default function EcoDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = usePLM();
  const [eco, setEco] = useState<ECO | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [bom, setBom] = useState<BOM | null>(null);
  const [loading, setLoading] = useState(true);

  // Comment Dialogs State
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    fetch(`/api/eco/${id}`)
      .then(r => r.json())
      .then(async (ecoData) => {
        setEco(ecoData);
        // fetch product
        if (ecoData.productId) {
          const pRes = await fetch(`/api/products/${ecoData.productId}`);
          setProduct(await pRes.json());
        }
        // fetch bom
        if (ecoData.bomId) {
          const bRes = await fetch(`/api/bom/${ecoData.bomId}`);
          setBom(await bRes.json());
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const handleStageChange = async (newStage: string, additionalPayload: any = {}) => {
    try {
      await fetch(`/api/eco/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage, ...additionalPayload }),
      });
      // refresh
      const res = await fetch(`/api/eco/${id}`);
      setEco(await res.json());
    } catch (error) {
      console.error("Failed to update ECO stage:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Loading..." breadcrumbs={[{ label: "ECOs", href: "/eco" }, { label: "Loading..." }]} />
        <div className="flex-1 flex items-center justify-center p-12">
          <p className="text-muted-foreground">Loading ECO details...</p>
        </div>
      </div>
    );
  }

  if (!eco || eco.error) {
    return (
      <div className="flex flex-col">
        <Header
          title="ECO Not Found"
          breadcrumbs={[
            { label: "Engineering Change Orders", href: "/eco" },
            { label: "Not Found" },
          ]}
        />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Engineering Change Order not found</p>
        </div>
      </div>
    );
  }

  const isAdmin = user?.role === "Admin";
  const isApprover = user?.role === "Approver" || isAdmin;
  const isEngineer = user?.role === "Engineering User" || isAdmin;
  
  const canApprove = eco.stage === "Approval" && isApprover;
  const canSubmit = eco.stage === "New" && isEngineer;
  const canApply = eco.stage === "Done" && isApprover;

  return (
    <div className="flex flex-col">
      <Header
        title={eco.title}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Engineering Change Orders", href: "/eco" },
          { label: eco.title },
        ]}
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-foreground">{eco.title}</h1>
              <Badge variant={eco.type === "Product" ? "default" : "secondary"}>
                {eco.type}
              </Badge>
              <StatusBadge status={eco.stage} />
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Created by {eco.createdBy}</span>
              <span>•</span>
              <span>Effective Date: {eco.effectiveDate}</span>
              {eco.versionUpdate && (
                <>
                  <span>•</span>
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    Version Update
                  </Badge>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {canSubmit && (
              <>
                <Button variant="secondary">
                  <Save className="mr-2 h-4 w-4" />
                  Save Draft
                </Button>
                <Button onClick={() => setIsSubmitDialogOpen(true)}>
                  <Send className="mr-2 h-4 w-4" />
                  Submit for Approval
                </Button>
              </>
            )}
            {canApprove && (
              <>
                <Button
                  variant="outline"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  onClick={() => setIsRejectDialogOpen(true)}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
                <Button
                  className="bg-success hover:bg-success/90 text-success-foreground"
                  onClick={() => handleStageChange("Done")}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </Button>
              </>
            )}
            {canApply && (
              <Button onClick={() => handleStageChange("Done")}>
                <Play className="mr-2 h-4 w-4" />
                Apply ECO
              </Button>
            )}
          </div>
        </div>

        {isEngineer && eco.rejectionComment && eco.stage === "Rejected" && (
          <div className="bg-destructive/10 border-l-4 border-destructive p-4 rounded relative">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-destructive flex items-center gap-2">
                  <XCircle className="h-4 w-4" />
                  ECO Rejected
                </h3>
                <p className="mt-1 text-sm text-foreground">
                  <span className="font-semibold">Reason:</span> {eco.rejectionComment}
                </p>
              </div>
              <Button 
                 variant="ghost" 
                 size="sm"
                 className="hover:bg-destructive/20"
                 onClick={() => {
                   fetch(`/api/eco/${id}`, {
                     method: "PUT",
                     headers: { "Content-Type": "application/json" },
                     body: JSON.stringify({ rejectionComment: null })
                   }).then(() => {
                     setEco({ ...eco, rejectionComment: undefined });
                   });
                 }}
              >
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {/* Stage Progress */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Workflow Progress</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6 items-center">
            <StageProgress currentStage={eco.stage} />
            
            {eco.stage === "Approval" && isApprover && eco.submissionComment && (
              <div className="w-full mt-4 p-4 border border-border bg-secondary/50 rounded-lg max-w-2xl text-left">
                <h4 className="font-semibold text-sm mb-2 text-muted-foreground flex items-center"><Send className="w-4 h-4 mr-2"/> Note from Engineering:</h4>
                <p className="text-sm font-medium">{eco.submissionComment}</p>
              </div>
            )}
            
          </CardContent>
        </Card>

        {/* Basic Information */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">ECO Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Title</span>
                <span className="text-sm font-medium text-foreground">{eco.title}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Type</span>
                <Badge variant={eco.type === "Product" ? "default" : "secondary"}>
                  {eco.type}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Product</span>
                <span className="text-sm font-medium text-foreground">{eco.productName}</span>
              </div>
              {eco.bomVersion && (
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">BoM Version</span>
                  <Badge variant="outline" className="font-mono">v{eco.bomVersion}</Badge>
                </div>
              )}
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Created By</span>
                <span className="text-sm font-medium text-foreground">{eco.createdBy}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Created Date</span>
                <span className="text-sm font-medium text-foreground">{eco.createdAt}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Last Updated</span>
                <span className="text-sm font-medium text-foreground">{eco.updatedAt}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Effective Date</span>
                <span className="text-sm font-medium text-foreground">{eco.effectiveDate}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Version Update</span>
                {eco.versionUpdate ? (
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    Yes
                  </Badge>
                ) : (
                  <span className="text-sm text-muted-foreground">No</span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Changes Comparison */}
        <Tabs defaultValue="changes" className="space-y-6">
          <TabsList className="bg-secondary">
            <TabsTrigger value="changes">Changes</TabsTrigger>
            <TabsTrigger value="comparison">Side-by-Side Comparison</TabsTrigger>
          </TabsList>

          <TabsContent value="changes" className="space-y-6">
            {/* Product Changes */}
            {eco.type === "Product" && eco.productChanges && (
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-lg">Product Changes</CardTitle>
                  <CardDescription>Changes to product attributes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ComparisonRow
                    label="Sale Price"
                    oldValue={eco.productChanges.oldSalePrice}
                    newValue={eco.productChanges.newSalePrice}
                    type="price"
                  />
                  <ComparisonRow
                    label="Cost Price"
                    oldValue={eco.productChanges.oldCostPrice}
                    newValue={eco.productChanges.newCostPrice}
                    type="price"
                  />
                  {eco.productChanges.addedAttachments.length > 0 && (
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-sm font-medium text-foreground mb-2">Added Attachments</p>
                      <div className="flex flex-wrap gap-2">
                        {eco.productChanges.addedAttachments.map((file, index) => (
                          <Badge key={index} variant="outline" className="bg-success/10 text-success border-success/30">
                            <Plus className="mr-1 h-3 w-3" />
                            {file}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {eco.productChanges.removedAttachments.length > 0 && (
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-sm font-medium text-foreground mb-2">Removed Attachments</p>
                      <div className="flex flex-wrap gap-2">
                        {eco.productChanges.removedAttachments.map((file, index) => (
                          <Badge key={index} variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">
                            <Minus className="mr-1 h-3 w-3" />
                            {file}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* BoM Changes */}
            {eco.type === "BoM" && (
              <>
                {eco.componentChanges && eco.componentChanges.length > 0 && (
                  <Card className="border-border bg-card">
                    <CardHeader>
                      <CardTitle className="text-lg">Component Changes</CardTitle>
                      <CardDescription>Changes to component quantities</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="rounded-lg border border-border overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted/50">
                            <tr>
                              <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Component</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Old Qty</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">New Qty</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Change</th>
                            </tr>
                          </thead>
                          <tbody>
                            {eco.componentChanges.map((change, index) => {
                              const diff = change.newQuantity - change.oldQuantity;
                              return (
                                <tr key={index} className="border-t border-border">
                                  <td className="px-4 py-3 text-sm font-medium text-foreground">
                                    {change.componentName}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <Badge variant="secondary">{change.oldQuantity}</Badge>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <Badge variant={diff !== 0 ? "default" : "secondary"}>
                                      {change.newQuantity}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {diff !== 0 ? (
                                      <Badge
                                        variant="outline"
                                        className={
                                          diff > 0
                                            ? "bg-success/10 text-success border-success/30"
                                            : "bg-destructive/10 text-destructive border-destructive/30"
                                        }
                                      >
                                        {diff > 0 ? <Plus className="mr-1 h-3 w-3" /> : <Minus className="mr-1 h-3 w-3" />}
                                        {Math.abs(diff)}
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-muted-foreground">
                                        <Equal className="mr-1 h-3 w-3" />
                                        No change
                                      </Badge>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {eco.operationChanges && eco.operationChanges.length > 0 && (
                  <Card className="border-border bg-card">
                    <CardHeader>
                      <CardTitle className="text-lg">Operation Changes</CardTitle>
                      <CardDescription>Changes to operation times</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="rounded-lg border border-border overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted/50">
                            <tr>
                              <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Operation</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Old Time</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">New Time</th>
                              <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Work Center</th>
                              <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Change</th>
                            </tr>
                          </thead>
                          <tbody>
                            {eco.operationChanges.map((change, index) => {
                              const diff = change.newTime - change.oldTime;
                              return (
                                <tr key={index} className="border-t border-border">
                                  <td className="px-4 py-3 text-sm font-medium text-foreground">
                                    {change.operationName}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <Badge variant="secondary">{change.oldTime} min</Badge>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <Badge variant={diff !== 0 ? "default" : "secondary"}>
                                      {change.newTime} min
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3">
                                    <Badge variant="outline">{change.workCenter}</Badge>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {diff !== 0 ? (
                                      <Badge
                                        variant="outline"
                                        className={
                                          diff < 0
                                            ? "bg-success/10 text-success border-success/30"
                                            : "bg-warning/10 text-warning border-warning/30"
                                        }
                                      >
                                        {diff > 0 ? `+${diff}` : diff} min
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-muted-foreground">
                                        <Equal className="mr-1 h-3 w-3" />
                                        No change
                                      </Badge>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="comparison">
            {eco.type === "Product" && eco.productChanges && product && (
              <div className="grid gap-6 md:grid-cols-2">
                {/* Current Version */}
                <Card className="border-border bg-card">
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-lg flex items-center gap-2">
                      Current Version
                      <Badge variant="outline" className="font-mono">v{product.currentVersion}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Sale Price</span>
                      <span className="text-sm font-medium text-foreground">
                        ${eco.productChanges.oldSalePrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Cost Price</span>
                      <span className="text-sm font-medium text-foreground">
                        ${eco.productChanges.oldCostPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="py-2">
                      <span className="text-sm text-muted-foreground">Attachments</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {product.attachments.map((file, index) => (
                          <Badge key={index} variant="secondary">{file}</Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Proposed Version */}
                <Card className="border-border bg-card border-info/50">
                  <CardHeader className="bg-info/10">
                    <CardTitle className="text-lg flex items-center gap-2">
                      Proposed Changes
                      {eco.versionUpdate && (
                        <Badge className="bg-info text-info-foreground">New Version</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Sale Price</span>
                      <span className={`text-sm font-medium ${
                        eco.productChanges.newSalePrice !== eco.productChanges.oldSalePrice
                          ? eco.productChanges.newSalePrice > eco.productChanges.oldSalePrice
                            ? "text-success"
                            : "text-destructive"
                          : "text-foreground"
                      }`}>
                        ${eco.productChanges.newSalePrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Cost Price</span>
                      <span className={`text-sm font-medium ${
                        eco.productChanges.newCostPrice !== eco.productChanges.oldCostPrice
                          ? eco.productChanges.newCostPrice > eco.productChanges.oldCostPrice
                            ? "text-warning"
                            : "text-success"
                          : "text-foreground"
                      }`}>
                        ${eco.productChanges.newCostPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="py-2">
                      <span className="text-sm text-muted-foreground">Attachments</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {product.attachments
                          .filter(f => !eco.productChanges?.removedAttachments.includes(f))
                          .map((file, index) => (
                            <Badge key={index} variant="secondary">{file}</Badge>
                          ))}
                        {eco.productChanges.addedAttachments.map((file, index) => (
                          <Badge key={`new-${index}`} variant="outline" className="bg-success/10 text-success border-success/30">
                            <Plus className="mr-1 h-3 w-3" />
                            {file}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {eco.type === "BoM" && bom && (
              <div className="grid gap-6 md:grid-cols-2">
                {/* Current BoM */}
                <Card className="border-border bg-card">
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-lg flex items-center gap-2">
                      Current BoM
                      <Badge variant="outline" className="font-mono">v{bom.version}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      {bom.components.map((comp, index) => (
                        <div key={index} className="flex items-center justify-between py-2 border-b border-border">
                          <span className="text-sm text-foreground">{comp.componentProduct}</span>
                          <Badge variant="secondary">{comp.quantity}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Proposed BoM */}
                <Card className="border-border bg-card border-info/50">
                  <CardHeader className="bg-info/10">
                    <CardTitle className="text-lg flex items-center gap-2">
                      Proposed BoM
                      {eco.versionUpdate && (
                        <Badge className="bg-info text-info-foreground">New Version</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      {eco.componentChanges?.map((change, index) => {
                        const diff = change.newQuantity - change.oldQuantity;
                        return (
                          <div key={index} className="flex items-center justify-between py-2 border-b border-border">
                            <span className="text-sm text-foreground">{change.componentName}</span>
                            <div className="flex items-center gap-2">
                              <Badge variant={diff !== 0 ? "default" : "secondary"}>
                                {change.newQuantity}
                              </Badge>
                              {diff !== 0 && (
                                <Badge
                                  variant="outline"
                                  className={
                                    diff > 0
                                      ? "bg-success/10 text-success border-success/30"
                                      : "bg-destructive/10 text-destructive border-destructive/30"
                                  }
                                >
                                  {diff > 0 ? `+${diff}` : diff}
                                </Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Submit Dialog */}
        <Dialog open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen}>
          <DialogContent className="border-border">
            <DialogHeader>
              <DialogTitle>Submit for Approval</DialogTitle>
              <DialogDescription>
                Provide an explanation for the requested changes or time extensions. This note will be visible to Approvers and Admins.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea
                placeholder="Reason for changes..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={4}
                className="bg-secondary/50 border-border"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsSubmitDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => {
                handleStageChange("Approval", { submissionComment: commentText });
                setIsSubmitDialogOpen(false);
                setCommentText("");
              }}>
                Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
          <DialogContent className="border-border border-destructive/30">
            <DialogHeader>
              <DialogTitle className="text-destructive font-semibold">Reject ECO</DialogTitle>
              <DialogDescription>
                Provide a reason for rejecting this Engineering Change Order. This will notify the original Engineer.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea
                placeholder="Reason for rejection..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={4}
                className="bg-destructive/5 border-destructive/30 text-destructive placeholder:text-destructive/50"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={() => {
                handleStageChange("Rejected", { rejectionComment: commentText });
                setIsRejectDialogOpen(false);
                setCommentText("");
              }}>
                Reject ECO
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
