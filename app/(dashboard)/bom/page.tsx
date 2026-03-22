"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { usePLM } from "@/lib/plm-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BomDiffViewer } from "@/components/plm/bom-diff-viewer";
import { TanStackTable } from "@/components/plm/tanstack-table";
import { AnimatedCard } from "@/components/plm/animated-card";
import { motion, AnimatePresence } from "framer-motion";
import { ColumnDef } from "@tanstack/react-table";
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Archive, 
  Trash2, 
  Minus, 
  GitCompare, 
  Clock, 
  Loader2,
  GripVertical,
  Layers 
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  salePrice: number;
  costPrice: number;
  status: string;
}

interface BillOfMaterials {
  id: string;
  productId: string;
  productName: string;
  version: string;
  components: Array<{ id: string; componentProduct: string; quantity: number }>;
  operations: Array<{ id: string; name: string; time: number; workCenter: string }>;
  status: string;
}

function SortableItem({ id, children }: { id: string; children: React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 0,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-2 mb-2 group">
      <div 
        {...attributes} 
        {...listeners} 
        className="cursor-grab active:cursor-grabbing p-2 text-muted-foreground hover:text-primary transition-colors hover:bg-primary/10 rounded-md"
      >
        <GripVertical className="h-4 w-4" />
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export default function BomPage() {
  const router = useRouter();
  const { user } = usePLM();
  const [boms, setBoms] = useState<BillOfMaterials[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newBom, setNewBom] = useState({
    productId: "",
    version: "",
  });
  const [baseVersion, setBaseVersion] = useState("1.0");
  const [bomComponents, setBomComponents] = useState([{ id: 'c1', componentProduct: "", quantity: 1 }]);
  const [bomOperations, setBomOperations] = useState([{ id: 'o1', name: "", time: 0, workCenter: "" }]);
  const [showPreview, setShowPreview] = useState(false);

  const canEdit = user?.role === "Admin" || user?.role === "Engineering User";

  const fetchData = useCallback(async () => {
    try {
      const [bomsRes, productsRes] = await Promise.all([
        fetch("/api/bom"),
        fetch("/api/products"),
      ]);
      const bomsData = await bomsRes.json();
      const productsData = await productsRes.json();
      setBoms(bomsData);
      setProducts(productsData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredBoms = boms.filter((bom) => {
    const matchesSearch = (bom.productName || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesProduct =
      productFilter === "all" || bom.productId === productFilter;
    const matchesStatus =
      statusFilter === "all" || bom.status === statusFilter;
    return matchesSearch && matchesProduct && matchesStatus;
  });

  const activeProducts = products.filter((p) => p.status === "Active");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEndComponents = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setBomComponents((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleDragEndOperations = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setBomOperations((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleCreateBom = async () => {
    try {
      await fetch("/api/bom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: newBom.productId,
          version: newBom.version || "1.0",
          components: bomComponents.filter(c => c.componentProduct),
          operations: bomOperations.filter(o => o.name),
          createdBy: user?.name || "System",
        }),
      });
      setIsCreateDialogOpen(false);
      setShowPreview(false);
      setNewBom({ productId: "", version: "" });
      setBomComponents([{ id: `c${Date.now()}`, componentProduct: "", quantity: 1 }]);
      setBomOperations([{ id: `o${Date.now()}`, name: "", time: 0, workCenter: "" }]);
      fetchData();
    } catch (error) {
      console.error("Failed to create BOM:", error);
    }
  };

  const handleArchiveBom = async (id: string) => {
    try {
      await fetch(`/api/bom/${id}`, { method: "DELETE" });
      fetchData();
    } catch (error) {
      console.error("Failed to archive BOM:", error);
    }
  };

  const columns: ColumnDef<BillOfMaterials>[] = [
    {
      accessorKey: "productName",
      header: "Product",
      cell: ({ row }) => (
        <span className="font-bold text-foreground group-hover:text-primary transition-colors">
          {row.original.productName}
        </span>
      ),
    },
    {
      accessorKey: "version",
      header: "Version",
      cell: ({ row }) => (
        <Badge variant="outline" className="font-mono text-[10px] bg-primary/5 border-primary/20 text-primary">
          v{row.original.version}
        </Badge>
      ),
    },
    {
      id: "componentsCount",
      header: "Components",
      cell: ({ row }) => (
        <span className="text-sm font-medium text-muted-foreground">
          {row.original.components?.length || 0} items
        </span>
      ),
    },
    {
      id: "operationsCount",
      header: "Operations",
      cell: ({ row }) => (
        <span className="text-sm font-medium text-muted-foreground">
          {row.original.operations?.length || 0} steps
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status as any} />,
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10 hover:text-primary transition-all rounded-full">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass border-white/10 p-1 min-w-[160px]">
            <DropdownMenuItem onClick={() => router.push(`/bom/${row.original.id}`)}>
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </DropdownMenuItem>
            {canEdit && row.original.status === "Active" && (
              <>
                <DropdownMenuItem onClick={() => router.push(`/eco/create?bomId=${row.original.id}`)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Create ECO
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleArchiveBom(row.original.id)}
                  className="text-destructive"
                >
                  <Archive className="mr-2 h-4 w-4" />
                  Archive
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Bills of Materials"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Bills of Materials" },
        ]}
      />

      <div className="flex-1 space-y-8 p-8 max-w-7xl mx-auto w-full">
        {/* Header Actions */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search BoMs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-80 bg-card/30 backdrop-blur-sm border-border/50 pl-10 focus:ring-primary/20 rounded-xl transition-all"
              />
            </div>

            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="w-48 bg-card/30 backdrop-blur-sm border-border/50 rounded-xl">
                <SelectValue placeholder="Product" />
              </SelectTrigger>
              <SelectContent className="glass border-white/10 max-h-[300px]">
                <SelectItem value="all">All Products</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 bg-card/30 backdrop-blur-sm border-border/50 rounded-xl">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="glass border-white/10">
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {canEdit && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
              >
                <Plus className="mr-2 h-4 w-4 stroke-[3]" />
                Create BoM
              </Button>
            </motion.div>
          )}
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center p-24">
            <Loader2 className="h-12 w-12 animate-spin text-primary/30" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="premium-shadow"
          >
            <TanStackTable
              columns={columns}
              data={filteredBoms}
              onRowClick={(row) => router.push(`/bom/${row.id}`)}
            />
          </motion.div>
        )}
      </div>


      <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
        setIsCreateDialogOpen(open);
        if (!open) setShowPreview(false);
      }}>
        <DialogContent className={cn("transition-all duration-300", showPreview ? "sm:max-w-4xl" : "sm:max-w-md")}>
          <div className="flex gap-6 h-full max-h-[85vh]">
            <div className={cn("flex-1 flex flex-col min-w-0", showPreview ? "border-r border-border pr-6" : "")}>
              <DialogHeader>
                <DialogTitle>Create New Bill of Materials</DialogTitle>
                <DialogDescription>
                  Create a new BoM version for a product
                </DialogDescription>
              </DialogHeader>
              
              <ScrollArea className="flex-1 mt-4 pr-3">
                <div className="space-y-4 py-1">
                  <div className="space-y-2">
                    <Label htmlFor="product">Product</Label>
                    <Select
                      value={newBom.productId}
                      onValueChange={(value) => {
                        const pBoms = boms.filter((b) => b.productId === value);
                        let nextV = "1.0";
                        if (pBoms.length > 0) {
                          const maxV = Math.max(...pBoms.map((b) => parseFloat(b.version) || 0));
                          nextV = (maxV + 0.1).toFixed(1);
                        }
                        setBaseVersion(nextV);
                        setNewBom({ ...newBom, productId: value, version: nextV })
                      }}
                    >
                      <SelectTrigger className="bg-secondary border-border">
                        <SelectValue placeholder="Select a product" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeProducts.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="version">Version</Label>
                    <div className="flex items-center gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="icon"
                        onClick={() => {
                          const current = parseFloat(newBom.version) || 0;
                          const base = parseFloat(baseVersion) || 0;
                          const prevMajor = Math.floor(current) - 1;
                          if (prevMajor <= Math.floor(base)) {
                            setNewBom({ ...newBom, version: baseVersion });
                          } else {
                            setNewBom({ ...newBom, version: prevMajor.toFixed(1) });
                          }
                        }}
                        disabled={newBom.version === baseVersion}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      
                      <Input
                        id="version"
                        readOnly
                        value={newBom.version}
                        className="bg-secondary border-border text-center flex-1 font-mono"
                      />

                      <Button 
                        type="button" 
                        variant="outline" 
                        size="icon"
                        onClick={() => {
                          const current = parseFloat(newBom.version) || 0;
                          setNewBom({ ...newBom, version: (Math.floor(current) + 1).toFixed(1) });
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Components</Label>
                      <Button 
                        type="button" 
                        variant="secondary" 
                        size="sm" 
                        className="h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"
                        onClick={() => setBomComponents([...bomComponents, { id: `c${Date.now()}`, componentProduct: "", quantity: 1 }])}
                      >
                        <Plus className="mr-2 h-3 w-3" />
                        Add Component
                      </Button>
                    </div>
                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEndComponents}
                    >
                      <SortableContext 
                        items={bomComponents.map(c => c.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-1">
                          {bomComponents.map((comp, idx) => (
                            <SortableItem key={comp.id} id={comp.id}>
                              <div className="flex items-center gap-2 bg-card/50 backdrop-blur-sm border border-border/50 p-2 rounded-xl group-hover:border-primary/30 transition-all">
                                <Input
                                  placeholder="Component Name"
                                  value={comp.componentProduct}
                                  onChange={(e) => {
                                    const newComps = [...bomComponents];
                                    newComps[idx].componentProduct = e.target.value;
                                    setBomComponents(newComps);
                                  }}
                                  className="bg-transparent border-none h-8 focus-visible:ring-0 px-1"
                                />
                                <Input
                                  type="number"
                                  placeholder="Qty"
                                  value={comp.quantity}
                                  onChange={(e) => {
                                    const newComps = [...bomComponents];
                                    newComps[idx].quantity = Number(e.target.value);
                                    setBomComponents(newComps);
                                  }}
                                  className="w-20 shrink-0 bg-secondary/50 border-none h-8 text-center rounded-lg"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive/50 hover:text-destructive hover:bg-destructive/10 h-8 w-8 shrink-0 rounded-lg"
                                  onClick={() => {
                                    const newComps = [...bomComponents];
                                    newComps.splice(idx, 1);
                                    setBomComponents(newComps);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </SortableItem>
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Operations</Label>
                      <Button 
                        type="button" 
                        variant="secondary" 
                        size="sm" 
                        className="h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"
                        onClick={() => setBomOperations([...bomOperations, { id: `o${Date.now()}`, name: "", time: 0, workCenter: "" }])}
                      >
                        <Plus className="mr-2 h-3 w-3" />
                        Add Operation
                      </Button>
                    </div>
                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEndOperations}
                    >
                      <SortableContext 
                        items={bomOperations.map(o => o.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-2">
                          {bomOperations.map((op, idx) => (
                            <SortableItem key={op.id} id={op.id}>
                              <div className="space-y-2 p-3 border border-border/50 rounded-xl bg-card/50 backdrop-blur-sm group-hover:border-primary/30 transition-all">
                                <div className="flex items-center gap-2">
                                  <Input
                                    placeholder="Operation Name"
                                    value={op.name}
                                    onChange={(e) => {
                                      const newOps = [...bomOperations];
                                      newOps[idx].name = e.target.value;
                                      setBomOperations(newOps);
                                    }}
                                    className="flex-1 bg-transparent border-none h-8 focus-visible:ring-0 font-bold p-0"
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive/50 hover:text-destructive hover:bg-destructive/10 h-8 w-8 shrink-0 rounded-lg"
                                    onClick={() => {
                                      const newOps = [...bomOperations];
                                      newOps.splice(idx, 1);
                                      setBomOperations(newOps);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                <div className="flex gap-2">
                                  <div className="relative flex-1">
                                    <Clock className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                                    <Input
                                      type="number"
                                      placeholder="Time (min)"
                                      value={op.time}
                                      onChange={(e) => {
                                        const newOps = [...bomOperations];
                                        newOps[idx].time = Number(e.target.value);
                                        setBomOperations(newOps);
                                      }}
                                      className="w-full bg-secondary/50 border-none h-8 pl-7 text-xs rounded-lg"
                                    />
                                  </div>
                                  <Input
                                    placeholder="Work Center"
                                    value={op.workCenter}
                                    onChange={(e) => {
                                      const newOps = [...bomOperations];
                                      newOps[idx].workCenter = e.target.value;
                                      setBomOperations(newOps);
                                    }}
                                    className="flex-[2] bg-secondary/50 border-none h-8 text-xs rounded-lg px-2"
                                  />
                                </div>
                              </div>
                            </SortableItem>
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  </div>
                </div>
              </ScrollArea>
            </div>
            
            {showPreview && (
              <div className="flex-1 flex flex-col min-w-0">
                <div className="flex items-center gap-2 mb-4">
                   <GitCompare className="h-4 w-4 text-primary" />
                   <h3 className="font-bold text-sm">Comparison against Active BoM</h3>
                </div>
                <ScrollArea className="flex-1 pr-3">
                  {(() => {
                    const activeBom = boms.find(b => b.productId === newBom.productId && b.status === 'Active');
                    return (
                      <BomDiffViewer 
                        oldComponents={activeBom?.components}
                        newComponents={bomComponents.filter(c => c.componentProduct)}
                        oldOperations={activeBom?.operations}
                        newOperations={bomOperations.filter(o => o.name)}
                        oldVersionLabel={`v${activeBom?.version || 'N/A'}`}
                        newVersionLabel={`v${newBom.version}`}
                      />
                    );
                  })()}
                </ScrollArea>
              </div>
            )}
          </div>

          <DialogFooter className={cn("pt-4 border-t border-border mt-2", showPreview ? "sm:justify-between" : "")}>
            <div className="flex gap-2">
              {newBom.productId && boms.find(b => b.productId === newBom.productId && b.status === 'Active') && (
                <Button 
                  variant="outline" 
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  className={cn(showPreview ? "bg-primary/10 border-primary/30" : "")}
                >
                  <GitCompare className="mr-2 h-4 w-4" />
                  {showPreview ? "Hide Preview" : "Preview Comparison"}
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateBom}>Create BoM</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
