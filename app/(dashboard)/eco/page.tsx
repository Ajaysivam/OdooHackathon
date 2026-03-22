"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { usePLM } from "@/lib/plm-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { TanStackTable } from "@/components/plm/tanstack-table";
import { AnimatedCard } from "@/components/plm/animated-card";
import { motion, AnimatePresence } from "framer-motion";
import { ColumnDef } from "@tanstack/react-table";
import { 
  CheckCircle, 
  XCircle, 
  Search, 
  Plus, 
  MoreHorizontal, 
  Eye, 
  Loader2,
  FileText,
  AlertCircle
} from "lucide-react";

interface EngineeringChangeOrder {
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
}

interface Product {
  id: string;
  name: string;
}

export default function EcoPage() {
  const router = useRouter();
  const { user } = usePLM();
  const [ecos, setEcos] = useState<EngineeringChangeOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [productFilter, setProductFilter] = useState<string>("all");
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [selectedEcoId, setSelectedEcoId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  const canCreate = user?.role === "Admin" || user?.role === "Engineering User";
  const canApprove = user?.role === "Admin" || user?.role === "Approver";

  const fetchData = useCallback(async () => {
    try {
      const [ecosRes, productsRes] = await Promise.all([
        fetch("/api/eco"),
        fetch("/api/products"),
      ]);
      const ecosData = await ecosRes.json();
      const productsData = await productsRes.json();
      setEcos(ecosData);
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

  const handleApprove = async (id: string) => {
    try {
      await fetch(`/api/eco/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "Done" }),
      });
      fetchData();
    } catch (error) {
      console.error("Failed to approve ECO:", error);
    }
  };

  const handleReject = async () => {
    if (!selectedEcoId) return;
    try {
      await fetch(`/api/eco/${selectedEcoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: "Rejected", rejectionComment: commentText }),
      });
      setIsRejectDialogOpen(false);
      setCommentText("");
      setSelectedEcoId(null);
      fetchData();
    } catch (error) {
      console.error("Failed to reject ECO:", error);
    }
  };

  const filteredEcos = ecos.filter((eco) => {
    const matchesSearch = (eco.title || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || eco.type === typeFilter;
    const matchesStage = stageFilter === "all" || eco.stage === stageFilter;
    const matchesProduct = productFilter === "all" || eco.productId === productFilter;
    return matchesSearch && matchesType && matchesStage && matchesProduct;
  });

  const columns: ColumnDef<EngineeringChangeOrder>[] = [
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => (
        <span className="font-bold text-foreground group-hover:text-primary transition-colors">
          {row.original.title}
        </span>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <Badge variant={row.original.type === "Product" ? "default" : "secondary"}>
          {row.original.type}
        </Badge>
      ),
    },
    {
      accessorKey: "productName",
      header: "Product",
    },
    {
       id: "bom",
       header: "BoM",
       cell: ({ row }) => row.original.bomVersion ? (
        <Badge variant="outline" className="font-mono text-[10px] bg-primary/5 border-primary/20 text-primary">
          v{row.original.bomVersion}
        </Badge>
      ) : (
        <span className="text-muted-foreground">-</span>
      ),
    },
    {
      accessorKey: "stage",
      header: "Stage",
      cell: ({ row }) => <StatusBadge status={row.original.stage} />,
    },
    {
      accessorKey: "effectiveDate",
      header: "Effective Date",
      cell: ({ row }) => (
        <span className="text-sm font-medium text-muted-foreground tabular-nums">
          {row.original.effectiveDate}
        </span>
      ),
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
            <DropdownMenuItem onClick={() => router.push(`/eco/${row.original.id}`)}>
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </DropdownMenuItem>
            {canApprove && row.original.stage === "Approval" && (
              <>
                <DropdownMenuSeparator className="bg-white/5" />
                <DropdownMenuItem
                  onClick={() => handleApprove(row.original.id)}
                  className="text-success focus:text-success"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedEcoId(row.original.id);
                    setIsRejectDialogOpen(true);
                  }}
                  className="text-destructive focus:text-destructive"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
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
        title="Engineering Change Orders"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Engineering Change Orders" },
        ]}
      />

      <div className="flex-1 space-y-8 p-8 max-w-7xl mx-auto w-full">
         <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 flex-wrap w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search ECOs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-80 bg-card/30 backdrop-blur-sm border-border/50 pl-10 focus:ring-primary/20 rounded-xl transition-all"
              />
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-36 bg-card/30 backdrop-blur-sm border-border/50 rounded-xl">
                <SelectValue placeholder="ECO Type" />
              </SelectTrigger>
              <SelectContent className="glass border-white/10">
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Product">Product</SelectItem>
                <SelectItem value="BoM">BoM</SelectItem>
              </SelectContent>
            </Select>

            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-36 bg-card/30 backdrop-blur-sm border-border/50 rounded-xl">
                <SelectValue placeholder="Stage" />
              </SelectTrigger>
              <SelectContent className="glass border-white/10">
                <SelectItem value="all">All Stages</SelectItem>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="Approval">Approval</SelectItem>
                <SelectItem value="Done">Done</SelectItem>
              </SelectContent>
            </Select>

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
          </div>

          {canCreate && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                onClick={() => router.push("/eco/create")}
                className="rounded-xl shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
              >
                <Plus className="mr-2 h-4 w-4 stroke-[3]" />
                Create ECO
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
              data={filteredEcos}
              onRowClick={(row) => router.push(`/eco/${row.id}`)}
            />
          </motion.div>
        )}
      </div>


      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent className="glass border-white/10 border-destructive/30">
          <DialogHeader>
            <DialogTitle className="text-destructive font-bold flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Reject ECO
            </DialogTitle>
            <DialogDescription className="text-muted-foreground/80">
              Provide a reason for rejecting this Engineering Change Order. This will notify the original Engineer.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Reason for rejection..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={4}
              className="bg-destructive/5 border-destructive/20 text-foreground placeholder:text-muted-foreground/50 rounded-xl focus:ring-destructive/20"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)} className="rounded-xl border-white/10 hover:bg-white/5">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} className="rounded-xl shadow-lg shadow-destructive/20 font-bold">
              Reject ECO
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
