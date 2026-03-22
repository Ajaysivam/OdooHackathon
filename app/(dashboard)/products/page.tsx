"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/plm/header";
import { StatusBadge } from "@/components/plm/status-badge";
import { TanStackTable } from "@/components/plm/tanstack-table";
import { AnimatedCard } from "@/components/plm/animated-card";
import { motion, AnimatePresence } from "framer-motion";
import { ColumnDef } from "@tanstack/react-table";
import { usePLM } from "@/lib/plm-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, MoreHorizontal, Eye, Edit, Archive, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
}

export default function ProductsPage() {
  const router = useRouter();
  const { user } = usePLM();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    salePrice: "",
    costPrice: "",
  });

  const canEdit = user?.role === "Admin" || user?.role === "Engineering User";

  const fetchProducts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (searchQuery) params.set("search", searchQuery);

      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCreateProduct = async () => {
    try {
      await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProduct.name,
          salePrice: parseFloat(newProduct.salePrice) || 0,
          costPrice: parseFloat(newProduct.costPrice) || 0,
        }),
      });
      setIsCreateDialogOpen(false);
      setNewProduct({ name: "", salePrice: "", costPrice: "" });
      fetchProducts();
    } catch (error) {
      console.error("Failed to create product:", error);
    }
  };

  const handleArchiveProduct = async (id: string) => {
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      fetchProducts();
    } catch (error) {
      console.error("Failed to archive product:", error);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
  };

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: "name",
      header: "Product Name",
      cell: ({ row }) => (
        <span className="font-bold text-foreground group-hover:text-primary transition-colors">
          {row.original.name}
        </span>
      ),
    },
    {
      accessorKey: "currentVersion",
      header: "Version",
      cell: ({ row }) => (
        <span className="font-mono text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded-md border border-primary/20">
          v{row.original.currentVersion}
        </span>
      ),
    },
    {
      accessorKey: "salePrice",
      header: "Sale Price",
      cell: ({ row }) => formatCurrency(row.original.salePrice),
    },
    {
      accessorKey: "costPrice",
      header: "Cost Price",
      cell: ({ row }) => formatCurrency(row.original.costPrice),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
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
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/products/${row.original.id}`);
              }}
              className="rounded-md focus:bg-primary/10 focus:text-primary"
            >
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </DropdownMenuItem>
            {canEdit && row.original.status === "Active" && (
              <>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/products/${row.original.id}?edit=true`);
                  }}
                  className="rounded-md focus:bg-primary/10 focus:text-primary"
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    handleArchiveProduct(row.original.id);
                  }}
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive rounded-md"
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
        title="Products"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Products" },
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
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-80 bg-card/30 backdrop-blur-sm border-border/50 pl-10 focus:ring-primary/20 rounded-xl transition-all"
              />
            </div>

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
                Create Product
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
          >
            <AnimatedCard className="premium-shadow">
              <TanStackTable
                columns={columns}
                data={products}
                onRowClick={(row) => router.push(`/products/${row.id}`)}
              />
            </AnimatedCard>
          </motion.div>
        )}
      </div>


      {/* Create Product Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Product</DialogTitle>
            <DialogDescription>
              Add a new product to the system
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="productName">Product Name</Label>
              <Input
                id="productName"
                placeholder="Enter product name"
                value={newProduct.name}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, name: e.target.value })
                }
                className="bg-secondary border-border"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="salePrice">Sale Price</Label>
                <Input
                  id="salePrice"
                  type="number"
                  placeholder="0.00"
                  value={newProduct.salePrice}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, salePrice: e.target.value })
                  }
                  className="bg-secondary border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="costPrice">Cost Price</Label>
                <Input
                  id="costPrice"
                  type="number"
                  placeholder="0.00"
                  value={newProduct.costPrice}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, costPrice: e.target.value })
                  }
                  className="bg-secondary border-border"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateProduct}>Create Product</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
