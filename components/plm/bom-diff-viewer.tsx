"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowRight, Plus, Minus, RefreshCw } from "lucide-react";

interface BomComponent {
  componentProduct: string;
  quantity: number;
}

interface BomOperation {
  name: string;
  time: number;
  workCenter: string;
}

interface BomDiffViewerProps {
  oldComponents?: BomComponent[];
  newComponents: BomComponent[];
  oldOperations?: BomOperation[];
  newOperations: BomOperation[];
  oldVersionLabel?: string;
  newVersionLabel?: string;
}

export function BomDiffViewer({
  oldComponents = [],
  newComponents,
  oldOperations = [],
  newOperations,
  oldVersionLabel = "Original",
  newVersionLabel = "Proposed",
}: BomDiffViewerProps) {
  
  // Helper to find diffs in components
  const getComponentDiffs = () => {
    const allNames = Array.from(new Set([
      ...oldComponents.map(c => c.componentProduct),
      ...newComponents.map(c => c.componentProduct)
    ]));

    return allNames.map(name => {
      const oldC = oldComponents.find(c => c.componentProduct === name);
      const newC = newComponents.find(c => c.componentProduct === name);
      
      let status: 'added' | 'removed' | 'modified' | 'unchanged' = 'unchanged';
      if (!oldC) status = 'added';
      else if (!newC) status = 'removed';
      else if (oldC.quantity !== newC.quantity) status = 'modified';

      return {
        name,
        oldQty: oldC?.quantity || 0,
        newQty: newC?.quantity || 0,
        status
      };
    });
  };

  // Helper to find diffs in operations
  const getOperationDiffs = () => {
    const allNames = Array.from(new Set([
      ...oldOperations.map(o => o.name),
      ...newOperations.map(o => o.name)
    ]));

    return allNames.map(name => {
      const oldO = oldOperations.find(o => o.name === name);
      const newO = newOperations.find(o => o.name === name);
      
      let status: 'added' | 'removed' | 'modified' | 'unchanged' = 'unchanged';
      if (!oldO) status = 'added';
      else if (!newO) status = 'removed';
      else if (oldO.time !== newO.time || oldO.workCenter !== newO.workCenter) status = 'modified';

      return {
        name,
        oldTime: oldO?.time || 0,
        newTime: newO?.time || 0,
        oldWorkCenter: oldO?.workCenter || '',
        newWorkCenter: newO?.workCenter || '',
        status
      };
    });
  };

  const compDiffs = getComponentDiffs();
  const opDiffs = getOperationDiffs();

  return (
    <div className="space-y-8">
      {/* Legend */}
      <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold opacity-60">
         <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-success" /> Added</div>
         <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-destructive" /> Removed</div>
         <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-warning" /> Changed</div>
      </div>

      {/* Components Section */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <RefreshCw className="h-3 w-3" /> Components Comparison
        </h3>
        <div className="grid gap-2">
          {compDiffs.map((diff, i) => (
            <div 
              key={i} 
              className={cn(
                "group flex items-center justify-between p-3 rounded-lg border border-border/40 transition-all",
                diff.status === 'added' && "bg-success/5 border-success/20",
                diff.status === 'removed' && "bg-destructive/5 border-destructive/20 opacity-60",
                diff.status === 'modified' && "bg-warning/5 border-warning/20",
                diff.status === 'unchanged' && "hover:bg-accent/30"
              )}
            >
              <div className="flex items-center gap-3">
                {diff.status === 'added' && <Plus className="h-3 w-3 text-success" />}
                {diff.status === 'removed' && <Minus className="h-3 w-3 text-destructive" />}
                <span className={cn(
                  "text-sm font-semibold",
                  diff.status === 'removed' && "line-through text-muted-foreground"
                )}>
                  {diff.name}
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs">
                {diff.status === 'modified' ? (
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-muted-foreground line-through">{diff.oldQty}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="text-warning font-bold">{diff.newQty}</span>
                  </div>
                ) : diff.status === 'added' ? (
                  <Badge variant="success" className="font-mono">+{diff.newQty}</Badge>
                ) : diff.status === 'removed' ? (
                  <Badge variant="destructive" className="font-mono">-{diff.oldQty}</Badge>
                ) : (
                  <span className="font-mono text-muted-foreground">{diff.newQty}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operations Section */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <RefreshCw className="h-3 w-3" /> Operations Comparison
        </h3>
        <div className="grid gap-2">
          {opDiffs.map((diff, i) => (
            <div 
              key={i} 
              className={cn(
                "group flex flex-col gap-2 p-3 rounded-lg border border-border/40 transition-all",
                diff.status === 'added' && "bg-success/5 border-success/20",
                diff.status === 'removed' && "bg-destructive/5 border-destructive/20 opacity-60",
                diff.status === 'modified' && "bg-warning/5 border-warning/20",
                diff.status === 'unchanged' && "hover:bg-accent/30"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {diff.status === 'added' && <Plus className="h-3 w-3 text-success" />}
                  {diff.status === 'removed' && <Minus className="h-3 w-3 text-destructive" />}
                  <span className={cn(
                    "text-sm font-semibold",
                    diff.status === 'removed' && "line-through text-muted-foreground"
                  )}>
                    {diff.name}
                  </span>
                </div>
                {diff.status === 'modified' && <Badge variant="warning" className="text-[10px]">CHANGED</Badge>}
              </div>

              <div className="grid grid-cols-2 gap-4 text-[11px] font-medium pt-1">
                <div className="space-y-1">
                   <p className="text-[9px] uppercase tracking-tighter text-muted-foreground opacity-60">Time (min)</p>
                   {diff.status === 'modified' && diff.oldTime !== diff.newTime ? (
                     <div className="flex items-center gap-2 font-mono">
                        <span className="text-muted-foreground line-through">{diff.oldTime}</span>
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        <span className="text-warning font-bold">{diff.newTime}</span>
                     </div>
                   ) : (
                     <span className="font-mono">{diff.newTime || diff.oldTime}</span>
                   )}
                </div>
                <div className="space-y-1">
                   <p className="text-[9px] uppercase tracking-tighter text-muted-foreground opacity-60">Work Center</p>
                   {diff.status === 'modified' && diff.oldWorkCenter !== diff.newWorkCenter ? (
                     <div className="flex items-center gap-2">
                        <span className="text-muted-foreground line-through">{diff.oldWorkCenter}</span>
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        <Badge variant="outline" className="text-[10px]">{diff.newWorkCenter}</Badge>
                     </div>
                   ) : (
                     <Badge variant="outline" className="text-[10px]">{diff.newWorkCenter || diff.oldWorkCenter}</Badge>
                   )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
