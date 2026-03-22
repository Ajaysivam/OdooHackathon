"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Package, Clock, DollarSign, GitCompare, Loader2 } from "lucide-react";
import { BomDiffViewer } from "./bom-diff-viewer";
import { cn } from "@/lib/utils";

interface ChangeDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: any;
  bomId?: string; // Extracted from log entry
}

export function ChangeDetailsModal({
  isOpen,
  onClose,
  title,
  data,
  bomId,
}: ChangeDetailsModalProps) {
  const [isComparing, setIsComparing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState<{
    entryBom: any;
    activeBom: any;
  } | null>(null);

  const handleCompare = async () => {
    if (!bomId) return;
    
    setLoading(true);
    try {
      // 1. Fetch details for the historical BoM
      const entryBomRes = await fetch(`/api/bom/${bomId}`);
      const entryBomData = await entryBomRes.json();
      
      if (!entryBomData || entryBomData.error) throw new Error("Entry BoM not found");

      // 2. Fetch the active BoM for the same product
      const activeBomRes = await fetch(`/api/bom?productId=${entryBomData.productId}&status=Active`);
      const activeBoms = await activeBomRes.json();
      const activeBomData = activeBoms[0];

      setComparisonData({
        entryBom: entryBomData,
        activeBom: activeBomData
      });
      setIsComparing(true);
    } catch (error) {
      console.error("Failed to fetch comparison data:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderProductChanges = () => {
    if (!data?.productChanges) return null;
    const { oldSalePrice, newSalePrice, oldCostPrice, newCostPrice } = data.productChanges;

    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-warning" />
          Price Changes
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-border p-3 bg-secondary/30">
            <p className="text-xs text-muted-foreground mb-1">Sale Price</p>
            <div className="flex items-center gap-2">
              <span className="text-sm line-through text-muted-foreground">${oldSalePrice}</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
              <span className="text-sm font-bold text-success">${newSalePrice}</span>
            </div>
          </div>
          <div className="rounded-lg border border-border p-3 bg-secondary/30">
            <p className="text-xs text-muted-foreground mb-1">Cost Price</p>
            <div className="flex items-center gap-2">
              <span className="text-sm line-through text-muted-foreground">${oldCostPrice}</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground" />
              <span className="text-sm font-bold text-success">${newCostPrice}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderComponentChanges = () => {
    if (!data?.componentChanges || data.componentChanges.length === 0) return null;

    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Package className="h-4 w-4 text-info" />
          Component Changes
        </h3>
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-2 text-left">Component</th>
                <th className="px-3 py-2 text-center">Old Qty</th>
                <th className="px-3 py-2 text-center">New Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.componentChanges.map((c: any, i: number) => (
                <tr key={i} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">{c.name || c.componentName}</td>
                  <td className="px-3 py-2 text-center text-muted-foreground">{c.oldQty ?? c.oldQuantity ?? c.qty}</td>
                  <td className="px-3 py-2 text-center">
                    {c.newQty !== undefined || c.newQuantity !== undefined ? (
                      <Badge variant={(c.newQty ?? c.newQuantity) > (c.oldQty ?? c.oldQuantity) ? "success" : "destructive"} className="px-1 text-[10px]">
                        {c.newQty ?? c.newQuantity}
                      </Badge>
                    ) : (
                      <Badge variant="outline">{c.qty}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderOperationChanges = () => {
    if (!data?.operationChanges || data.operationChanges.length === 0) return null;

    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Clock className="h-4 w-4 text-success" />
          Operation Changes
        </h3>
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-2 text-left">Operation</th>
                <th className="px-3 py-2 text-center">Old Time</th>
                <th className="px-3 py-2 text-center">New Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.operationChanges.map((o: any, i: number) => (
                <tr key={i} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">{o.name || o.operationName} <span className="text-[10px] text-muted-foreground">({o.workCenter})</span></td>
                  <td className="px-3 py-2 text-center text-muted-foreground">{o.oldTime ?? o.time}m</td>
                  <td className="px-3 py-2 text-center">
                    {o.newTime !== undefined ? (
                      <Badge variant={o.newTime > (o.oldTime ?? o.time) ? "warning" : "success"} className="px-1 text-[10px]">
                        {o.newTime}m
                      </Badge>
                    ) : (
                      <Badge variant="outline">{o.time}m</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderInitialState = () => {
    if (data?.type !== 'BOM' || !data.components) return null;

    return (
      <div className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Package className="h-4 w-4 text-info" />
            Components Snapshot
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {data.components.map((c: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-2 rounded border border-border bg-secondary/20">
                <span className="text-xs font-medium truncate mr-2">{c.name}</span>
                <Badge variant="secondary" className="h-5 px-1.5">{c.qty}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-success" />
            Operations Snapshot
          </h3>
          <div className="space-y-2">
            {data.operations.map((o: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-2 rounded border border-border bg-secondary/20">
                <div className="flex flex-col">
                   <span className="text-xs font-medium">{o.name}</span>
                   <span className="text-[10px] text-muted-foreground">{o.workCenter}</span>
                </div>
                <Badge variant="outline" className="h-5 px-1.5">{o.time} min</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const handleClose = () => {
    setIsComparing(false);
    setComparisonData(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className={cn(
        "transition-all duration-300 border-border bg-card",
        isComparing ? "sm:max-w-4xl" : "sm:max-w-[500px]"
      )}>
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="text-xl font-bold text-foreground">
              {isComparing && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsComparing(false)} 
                  className="mr-2 h-7 w-7 p-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              {isComparing ? "Version Comparison" : title}
            </DialogTitle>
            
            {!isComparing && bomId && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleCompare} 
                disabled={loading}
                className="h-8 gap-2"
              >
                {loading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <GitCompare className="h-3 w-3" />
                )}
                Compare with Latest
              </Button>
            )}
          </div>
          <DialogDescription>
            {isComparing 
              ? `Comparing v${comparisonData?.entryBom?.version} with current Active version.`
              : "Detailed historical snapshot of this action."}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className={cn(
          "pr-4 mt-2",
          isComparing ? "max-h-[80vh]" : "max-h-[60vh]"
        )}>
          <div className="space-y-8 py-4">
            {isComparing && comparisonData ? (
              <BomDiffViewer 
                oldComponents={comparisonData.entryBom.components}
                newComponents={comparisonData.activeBom?.components || []}
                oldOperations={comparisonData.entryBom.operations}
                newOperations={comparisonData.activeBom?.operations || []}
                oldVersionLabel={`v${comparisonData.entryBom.version} (This Version)`}
                newVersionLabel={`v${comparisonData.activeBom?.version || 'N/A'} (Active)`}
              />
            ) : data ? (
              data.type === 'ECO' ? (
                <>
                  {/* ECO Metadata Header */}
                  <div className="rounded-lg border border-border p-4 bg-secondary/20 space-y-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      {data.ecoTitle && (
                        <Badge variant="outline" className="text-xs font-bold">{data.ecoTitle}</Badge>
                      )}
                      {data.ecoType && (
                        <Badge variant={data.ecoType === 'Product' ? 'default' : 'secondary'} className="text-[10px]">
                          {data.ecoType} Change
                        </Badge>
                      )}
                      {data.stage && (
                        <Badge variant={
                          data.stage === 'Rejected' ? 'destructive' :
                          data.stage === 'Approval' ? 'warning' : 'outline'
                        } className="text-[10px]">
                          Stage: {data.stage}
                        </Badge>
                      )}
                    </div>
                    {data.submissionComment && (
                      <div className="mt-2 text-xs text-muted-foreground italic border-l-2 border-info pl-3">
                        <span className="font-bold text-info not-italic">Submission Note:</span> {data.submissionComment}
                      </div>
                    )}
                    {data.rejectionComment && (
                      <div className="mt-2 text-xs text-muted-foreground italic border-l-2 border-destructive pl-3">
                        <span className="font-bold text-destructive not-italic">Rejection Reason:</span> {data.rejectionComment}
                      </div>
                    )}
                  </div>
                  {renderProductChanges()}
                  {renderComponentChanges()}
                  {renderOperationChanges()}
                  {!data.productChanges && (!data.componentChanges || data.componentChanges.length === 0) && (!data.operationChanges || data.operationChanges.length === 0) && (
                    <p className="text-xs text-muted-foreground text-center py-4 italic">No specific field changes were recorded for this ECO action.</p>
                  )}
                </>
              ) : (
                renderInitialState()
              )
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                   <Clock className="h-8 w-8 text-muted-foreground opacity-20" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Older System Record</p>
                  <p className="text-xs text-muted-foreground max-w-[250px]">
                    Detailed change snapshots were not captured for records created before the system upgrade.
                  </p>
                </div>
                {bomId ? (
                   <Button variant="secondary" size="sm" onClick={handleCompare} disabled={loading} className="mt-4">
                     {loading ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <GitCompare className="h-3 w-3 mr-2" />}
                     Generate Comparison
                   </Button>
                ) : (
                   <Badge variant="outline" className="mt-4">Legacy Format</Badge>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
