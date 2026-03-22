"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePLM } from "@/lib/plm-context";
import { Header } from "@/components/plm/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedCard } from "@/components/plm/animated-card";
import { 
  Save, 
  Send, 
  Upload, 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  Settings, 
  FileText, 
  Layers, 
  AlertCircle,
  Clock,
  ArrowRight,
  Plus,
  Trash2,
  Loader2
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

const STEPS = [
  { id: 1, title: "Context", icon: Layers, description: "Select target product" },
  { id: 2, title: "Definition", icon: FileText, description: "Basic ECO details" },
  { id: 3, title: "Changes", icon: Settings, description: "Specify modifications" },
  { id: 4, title: "Review", icon: Check, description: "Final confirmation" },
];

function CreateEcoForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = usePLM();
  const initialProductId = searchParams.get("productId") || "";
  const initialBomId = searchParams.get("bomId") || "";

  const [step, setStep] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [boms, setBoms] = useState<BillOfMaterials[]>([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    title: "",
    type: initialBomId ? "BoM" : "Product",
    productId: initialProductId,
    bomId: initialBomId,
    effectiveDate: "",
    versionUpdate: true,
    newSalePrice: "",
    newCostPrice: "",
    attachments: [] as string[],
  });

  const [componentChanges, setComponentChanges] = useState<
    Array<{ componentName: string; oldQuantity: number; newQuantity: number }>
  >([]);

  const [operationChanges, setOperationChanges] = useState<
    Array<{ operationName: string; oldTime: number; newTime: number; workCenter: string }>
  >([]);

  const fetchData = useCallback(async () => {
    try {
      const [productsRes, bomsRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/bom"),
      ]);
      const productsData = await productsRes.json();
      const bomsData = await bomsRes.json();
      setProducts(productsData);
      setBoms(bomsData);

      if (initialBomId) {
        const bom = bomsData.find((b: BillOfMaterials) => b.id === initialBomId);
        if (bom) {
          setFormData(prev => ({ ...prev, productId: bom.productId }));
          setComponentChanges(bom.components.map((c: any) => ({
            componentName: c.componentProduct,
            oldQuantity: c.quantity,
            newQuantity: c.quantity,
          })));
          setOperationChanges(bom.operations.map((o: any) => ({
            operationName: o.name,
            oldTime: o.time,
            newTime: o.time,
            workCenter: o.workCenter,
          })));
        }
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, [initialBomId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // When BOM is selected, load its components/operations
  useEffect(() => {
    if (formData.bomId && boms.length > 0) {
      const bom = boms.find(b => b.id === formData.bomId);
      if (bom) {
        setComponentChanges(bom.components.map(c => ({
          componentName: c.componentProduct,
          oldQuantity: c.quantity,
          newQuantity: c.quantity,
        })));
        setOperationChanges(bom.operations.map(o => ({
          operationName: o.name,
          oldTime: o.time,
          newTime: o.time,
          workCenter: o.workCenter,
        })));
      }
    }
  }, [formData.bomId, boms]);

  const nextStep = () => {
    if (step < 4) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const isStepValid = (s: number) => {
    switch (s) {
      case 1:
        return !!(formData.productId && (formData.type === "Product" || formData.bomId));
      case 2:
        return formData.title.length > 3 && !!formData.effectiveDate;
      default:
        return true;
    }
  };

  const updateComponentQuantity = (index: number, newQuantity: number) => {
    const updated = [...componentChanges];
    updated[index].newQuantity = newQuantity;
    setComponentChanges(updated);
  };

  const updateOperationTime = (index: number, newTime: number) => {
    const updated = [...operationChanges];
    updated[index].newTime = newTime;
    setOperationChanges(updated);
  };

  const handleSubmit = async (stage: "New" | "Approval") => {
    try {
      const body: Record<string, any> = {
        title: formData.title,
        type: formData.type,
        productId: formData.productId,
        bomId: formData.type === "BoM" ? formData.bomId : undefined,
        bomVersion: formData.type === "BoM" ? boms.find(b => b.id === formData.bomId)?.version : undefined,
        createdBy: user?.name || "System",
        effectiveDate: formData.effectiveDate || undefined,
        versionUpdate: formData.versionUpdate,
        stage
      };

      if (formData.type === "Product") {
        const selectedProduct = products.find(p => p.id === formData.productId);
        body.productChanges = {
          oldSalePrice: selectedProduct?.salePrice || 0,
          newSalePrice: parseFloat(formData.newSalePrice) || (selectedProduct?.salePrice || 0),
          oldCostPrice: selectedProduct?.costPrice || 0,
          newCostPrice: parseFloat(formData.newCostPrice) || (selectedProduct?.costPrice || 0),
          addedAttachments: formData.attachments,
          removedAttachments: [],
        };
      }

      if (formData.type === "BoM") {
        body.componentChanges = componentChanges.map((c, i) => ({
          componentId: String(i + 1),
          componentName: c.componentName,
          oldQuantity: c.oldQuantity,
          newQuantity: c.newQuantity,
        }));
        body.operationChanges = operationChanges.map((o, i) => ({
          operationId: String(i + 1),
          operationName: o.operationName,
          oldTime: o.oldTime,
          newTime: o.newTime,
          workCenter: o.workCenter,
        }));
      }

      const response = await fetch("/api/eco", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        router.push("/eco");
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to create ECO:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Create ECO" breadcrumbs={[{ label: "ECOs", href: "/eco" }, { label: "Create" }]} />
        <div className="flex items-center justify-center p-24">
          <Loader2 className="h-12 w-12 animate-spin text-primary/30" />
        </div>
      </div>
    );
  }

  const selectedProduct = products.find(p => p.id === formData.productId);

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Create Engineering Change Order"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "ECOs", href: "/eco" },
          { label: "Create" },
        ]}
      />

      <div className="flex-1 max-w-4xl mx-auto w-full p-8 space-y-8">
        {/* Stepper */}
        <div className="relative flex justify-between">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-white/5 -translate-y-1/2" />
          <div 
            className="absolute top-1/2 left-0 h-0.5 bg-primary transition-all duration-500 ease-out -translate-y-1/2" 
            style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
          />
          
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isCompleted = step > s.id;

            return (
              <div key={s.id} className="relative z-10 flex flex-col items-center">
                <motion.div
                  initial={false}
                  animate={{
                    scale: isActive ? 1.2 : 1,
                    backgroundColor: isActive || isCompleted ? "var(--primary)" : "rgba(255,255,255,0.05)",
                    borderColor: isActive ? "var(--primary)" : "rgba(255,255,255,0.1)",
                  }}
                  className={`h-10 w-10 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${
                    isActive ? "shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]" : ""
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4 text-primary-foreground" />
                  ) : (
                    <Icon className={`h-4 w-4 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  )}
                </motion.div>
                <div className="mt-3 text-center">
                  <p className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                    {s.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="min-h-[450px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              <AnimatedCard className="p-8">
                {step === 1 && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-3">
                      <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">Change Type</Label>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { id: "Product", label: "Product Change", desc: "Modify attributes like price, status", icon: Layers },
                          { id: "BoM", label: "BoM Change", desc: "Modify components or operations", icon: Settings }
                        ].map((t) => (
                          <div
                            key={t.id}
                            onClick={() => setFormData(p => ({ ...p, type: t.id as any, productId: "", bomId: "" }))}
                            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all duration-300 group ${
                              formData.type === t.id 
                                ? "bg-primary/10 border-primary shadow-[0_0_20px_rgba(var(--primary-rgb),0.2)]" 
                                : "bg-white/5 border-white/5 hover:border-white/20"
                            }`}
                          >
                            <t.icon className={`h-6 w-6 mb-3 ${formData.type === t.id ? "text-primary" : "text-muted-foreground"}`} />
                            <p className="font-bold text-sm mb-1">{t.label}</p>
                            <p className="text-[10px] text-muted-foreground leading-relaxed">{t.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">Target Product</Label>
                      <Select 
                        value={formData.productId} 
                        onValueChange={(v) => setFormData(prev => ({ ...prev, productId: v, bomId: "" }))}
                      >
                        <SelectTrigger className="bg-white/5 border-white/10 rounded-2xl h-14 text-base focus:ring-primary/20">
                          <SelectValue placeholder="Select a product to modify" />
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10 max-h-[300px]">
                          {products.map(p => (
                            <SelectItem key={p.id} value={p.id} className="h-12">{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.type === "BoM" && formData.productId && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-3 border-t border-white/5 pt-6"
                      >
                        <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">Target BoM Version</Label>
                        <Select 
                          value={formData.bomId} 
                          onValueChange={(v) => setFormData(prev => ({ ...prev, bomId: v }))}
                        >
                          <SelectTrigger className="bg-white/5 border-white/10 rounded-2xl h-14 text-base">
                            <SelectValue placeholder="Select BoM version" />
                          </SelectTrigger>
                          <SelectContent className="glass border-white/10">
                            {boms
                              .filter(b => b.productId === formData.productId)
                              .map(b => (
                                <SelectItem key={b.id} value={b.id} className="h-12">
                                  <div className="flex items-center justify-between w-full gap-8">
                                    <span>v{b.version}</span>
                                    <Badge variant="outline" className="text-[10px] uppercase">{b.status}</Badge>
                                  </div>
                                </SelectItem>
                              ))
                            }
                          </SelectContent>
                        </Select>
                      </motion.div>
                    )}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-8">
                    <div className="space-y-3">
                      <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">ECO Title</Label>
                      <Input
                        placeholder="e.g., Optimize Motor Assembly for efficiency"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        className="bg-white/5 border-white/10 rounded-2xl h-14 text-xl font-bold focus:ring-primary/20"
                      />
                      <p className="text-[10px] text-muted-foreground ml-1">Provide a clear, descriptive title for this change order.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <Label className="text-xs font-black text-primary uppercase tracking-[0.2em] flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          Effective Date
                        </Label>
                        <Input
                          type="date"
                          value={formData.effectiveDate}
                          onChange={(e) => setFormData(prev => ({ ...prev, effectiveDate: e.target.value }))}
                          className="bg-white/5 border-white/10 rounded-2xl h-14 focus:ring-primary/20"
                        />
                      </div>

                      <div className="flex flex-col justify-end">
                        <div className="flex items-center space-x-4 p-4 bg-white/5 rounded-2xl border border-white/10 h-14 group hover:border-primary/30 transition-colors">
                          <Checkbox
                            id="versionUpdate"
                            checked={formData.versionUpdate}
                            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, versionUpdate: !!checked }))}
                            className="h-5 w-5 border-primary data-[state=checked]:bg-primary rounded-md"
                          />
                          <Label htmlFor="versionUpdate" className="text-sm font-bold cursor-pointer group-hover:text-primary transition-colors">
                            Auto-increment Version (v+0.1)
                          </Label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-8">
                    {formData.type === "Product" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3 p-6 bg-white/5 rounded-2xl border border-white/10">
                          <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">Sale Price</Label>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-2xl font-black text-muted-foreground/30">${selectedProduct?.salePrice}</span>
                            <ArrowRight className="h-4 w-4 text-primary" />
                            <div className="relative flex-1">
                              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-bold">$</span>
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={formData.newSalePrice}
                                onChange={(e) => setFormData(prev => ({ ...prev, newSalePrice: e.target.value }))}
                                className="bg-primary/5 border-primary/20 rounded-xl h-12 pl-10 text-xl font-black focus:ring-primary/20"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3 p-6 bg-white/5 rounded-2xl border border-white/10">
                          <Label className="text-xs font-black text-primary uppercase tracking-[0.2em]">Cost Price</Label>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-2xl font-black text-muted-foreground/30">${selectedProduct?.costPrice}</span>
                            <ArrowRight className="h-4 w-4 text-primary" />
                            <div className="relative flex-1">
                              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-primary font-bold">$</span>
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={formData.newCostPrice}
                                onChange={(e) => setFormData(prev => ({ ...prev, newCostPrice: e.target.value }))}
                                className="bg-primary/5 border-primary/20 rounded-xl h-12 pl-10 text-xl font-black focus:ring-primary/20"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-10">
                        {/* Component Changes */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between px-2">
                            <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em]">Material Quantities</h3>
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-bold px-3">
                              {componentChanges.length} Components
                            </Badge>
                          </div>
                          <div className="rounded-2xl border border-white/5 overflow-hidden glass">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-white/5 border-b border-white/5">
                                <tr>
                                  <th className="px-6 py-4 font-black text-muted-foreground tracking-widest text-[10px]">DESCRIPTION</th>
                                  <th className="px-4 py-4 font-black text-muted-foreground text-center tracking-widest text-[10px]">OLD QTY</th>
                                  <th className="px-6 py-4 font-black text-muted-foreground text-center tracking-widest text-[10px]">NEW QTY</th>
                                </tr>
                              </thead>
                              <tbody>
                                {componentChanges.map((c, i) => (
                                  <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4 font-bold">{c.componentName}</td>
                                    <td className="px-4 py-4 text-center font-mono text-muted-foreground/40">{c.oldQuantity}</td>
                                    <td className="px-6 py-4">
                                      <Input
                                        type="number"
                                        value={c.newQuantity}
                                        onChange={(e) => updateComponentQuantity(i, parseFloat(e.target.value))}
                                        className="w-24 mx-auto h-9 bg-primary/10 border-primary/30 text-center font-black rounded-lg focus:ring-offset-0 focus:ring-primary/40 transition-all"
                                      />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Operation Changes */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between px-2">
                            <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em]">Operational Times</h3>
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 font-bold px-3">
                              {operationChanges.length} Stages
                            </Badge>
                          </div>
                          <div className="rounded-2xl border border-white/5 overflow-hidden glass">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-white/5 border-b border-white/5">
                                <tr>
                                  <th className="px-6 py-4 font-black text-muted-foreground tracking-widest text-[10px]">OPERATION</th>
                                  <th className="px-4 py-4 font-black text-muted-foreground tracking-widest text-[10px]">WORK CENTER</th>
                                  <th className="px-4 py-4 font-black text-muted-foreground text-center tracking-widest text-[10px]">OLD (M)</th>
                                  <th className="px-6 py-4 font-black text-muted-foreground text-center tracking-widest text-[10px]">NEW (M)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {operationChanges.map((o, i) => (
                                  <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4 font-bold">{o.operationName}</td>
                                    <td className="px-4 py-4">
                                      <Badge variant="outline" className="text-[10px] font-bold border-white/10 uppercase py-0.5">{o.workCenter}</Badge>
                                    </td>
                                    <td className="px-4 py-4 text-center font-mono text-muted-foreground/40">{o.oldTime}</td>
                                    <td className="px-6 py-4">
                                      <Input
                                        type="number"
                                        value={o.newTime}
                                        onChange={(e) => updateOperationTime(i, parseFloat(e.target.value))}
                                        className="w-24 mx-auto h-9 bg-primary/10 border-primary/30 text-center font-black rounded-lg focus:ring-primary/40 transition-all"
                                      />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-10 animate-in zoom-in-95 duration-500">
                    <div className="p-8 bg-primary/5 border-2 border-primary/20 rounded-[32px] relative overflow-hidden group">
                      <div className="absolute -top-10 -right-10 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-1000 rotate-12">
                        {formData.type === "Product" ? <Layers size={210} /> : <Settings size={210} />}
                      </div>
                      <div className="relative z-10">
                        <Badge className="mb-4 bg-primary hover:bg-primary font-black px-4 py-1 rounded-full uppercase tracking-widest text-[10px]">
                          {formData.type} ECO
                        </Badge>
                        <h4 className="text-4xl font-black mb-3 tracking-tight">{formData.title}</h4>
                        <div className="flex items-center gap-6 text-muted-foreground">
                          <p className="flex items-center gap-2 text-sm font-bold bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                            <Layers className="h-4 w-4 text-primary" />
                            {selectedProduct?.name}
                          </p>
                          <p className="flex items-center gap-2 text-sm font-bold bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                            <Clock className="h-4 w-4 text-primary" />
                            {formData.effectiveDate || "Immediate"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-6 bg-white/3 rounded-2xl border border-white/5 flex flex-col justify-center">
                        <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Version Policy</Label>
                        <p className="text-lg font-black">{formData.versionUpdate ? "AUTO-INCREMENT (v+0.1)" : "RETAIN CURRENT VERSION"}</p>
                      </div>
                      <div className="p-6 bg-white/3 rounded-2xl border border-white/5 flex flex-col justify-center">
                        <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">Change Scope</Label>
                        <p className="text-lg font-black">
                          {formData.type === "Product" 
                            ? "PRICE & ATTRIBUTES" 
                            : `${componentChanges.length} COMPONENTS | ${operationChanges.length} OPERATIONS`
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-5 p-6 bg-primary/5 rounded-3xl border border-primary/10">
                      <div className="bg-primary/20 p-3 rounded-2xl">
                        <AlertCircle className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-black text-primary uppercase tracking-tight mb-1">Final Approval Required</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">By submitting this order, it will be immediately routed to the Engineering Approval Board. Notifications will be sent to all stakeholders once high-priority actions are required.</p>
                      </div>
                    </div>
                  </div>
                )}
              </AnimatedCard>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-8 border-t border-white/5 mt-auto">
          <Button
            variant="ghost"
            onClick={prevStep}
            disabled={step === 1}
            className="rounded-2xl h-14 px-8 hover:bg-white/5 text-muted-foreground font-black uppercase tracking-widest text-xs transition-all"
          >
            <ChevronLeft className="mr-3 h-4 w-4" />
            Previous Step
          </Button>

          <div className="flex items-center gap-4">
            {step < 4 ? (
              <Button
                onClick={nextStep}
                disabled={!isStepValid(step)}
                className="rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest text-xs h-14 px-12 shadow-[0_10px_30px_rgba(var(--primary-rgb),0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Next Stage
                <ChevronRight className="ml-3 h-4 w-4 stroke-[4]" />
              </Button>
            ) : (
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => handleSubmit("New")}
                  className="rounded-2xl h-14 px-8 border-white/10 hover:bg-white/5 font-black uppercase tracking-widest text-xs transition-all"
                >
                  <Save className="mr-3 h-4 w-4" />
                  Save Draft
                </Button>
                <Button
                  onClick={() => handleSubmit("Approval")}
                  className="rounded-2xl bg-success hover:bg-success/90 text-success-foreground font-black uppercase tracking-widest text-xs h-14 px-12 shadow-[0_10px_30px_rgba(var(--success-rgb),0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <Send className="mr-3 h-4 w-4" />
                  Request Approval
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CreateEcoPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col min-h-screen bg-background">
        <Header title="Create ECO" breadcrumbs={[{ label: "ECOs", href: "/eco" }, { label: "Create" }]} />
        <div className="flex-1 flex items-center justify-center">
          <div className="relative">
            <Loader2 className="h-16 w-16 animate-spin text-primary/20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-6 w-6 bg-primary rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    }>
      <CreateEcoForm />
    </Suspense>
  );
}
