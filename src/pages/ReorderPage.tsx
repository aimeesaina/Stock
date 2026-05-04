import { useState } from "react";
import { RefreshCw, ShoppingCart, Search, Package, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useStockItems, type StockItem } from "@/hooks/useStockItems";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/i18n/LanguageContext";

export default function ReorderPage() {
  const { data: items = [], isLoading } = useStockItems();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { t } = useLanguage();

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const needsReorder = items.filter((i) => i.quantity_on_hand <= i.minimum_stock_level);
  const allItems = items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()));

  const toggleSelect = (id: string) => {
    setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };

  const selectAllNeeding = () => {
    const ids = new Set(needsReorder.map((i) => i.id));
    setSelected(ids);
    const defaultQtys: Record<string, number> = {};
    needsReorder.forEach((i) => { defaultQtys[i.id] = Math.max(i.minimum_stock_level * 2 - i.quantity_on_hand, 1); });
    setQuantities((prev) => ({ ...prev, ...defaultQtys }));
  };

  const getReorderQty = (item: StockItem) => quantities[item.id] || Math.max(item.minimum_stock_level * 2 - item.quantity_on_hand, 1);

  const openConfirm = () => {
    if (selected.size === 0) { toast({ title: t("reorder.noSelected"), description: t("reorder.selectToReorder"), variant: "destructive" }); return; }
    setDialogOpen(true);
  };

  const submitReorder = async () => {
    setSubmitting(true);
    try {
      const selectedItems = items.filter((i) => selected.has(i.id));
      for (const item of selectedItems) {
        const qty = getReorderQty(item);
        const { error: txError } = await supabase.from("stock_transactions").insert({ stock_item_id: item.id, transaction_type: "received", quantity: qty, reference: `REORDER-${Date.now()}`, notes: `Reorder: ${qty} ${item.unit} of ${item.name}` });
        if (txError) throw txError;
        const { error: updateError } = await supabase.from("stock_items").update({ quantity_on_hand: item.quantity_on_hand + qty, quantity_received: item.quantity_received + qty, status: item.quantity_on_hand + qty > item.minimum_stock_level ? "in_stock" : "low_stock" }).eq("id", item.id);
        if (updateError) throw updateError;
      }
      qc.invalidateQueries({ queryKey: ["stock_items"] });
      qc.invalidateQueries({ queryKey: ["stock_transactions"] });
      toast({ title: t("reorder.submitted"), description: `${selectedItems.length} ${t("reorder.restocked")}` });
      setSelected(new Set()); setQuantities({}); setDialogOpen(false);
    } catch (err: any) { toast({ title: t("common.error"), description: err.message, variant: "destructive" }); }
    finally { setSubmitting(false); }
  };

  const statusBadge = (item: StockItem) => {
    if (item.quantity_on_hand <= 0) return <Badge variant="destructive" className="text-xs">{t("reorder.outOfStock")}</Badge>;
    if (item.quantity_on_hand <= item.minimum_stock_level) return <Badge className="bg-warning/10 text-warning border border-warning/20 text-xs">{t("reorder.lowStock")}</Badge>;
    return <Badge className="bg-success/10 text-success border border-success/20 text-xs">{t("reorder.inStock")}</Badge>;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><RefreshCw className="h-6 w-6 text-primary" />{t("reorder.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("reorder.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={selectAllNeeding} disabled={needsReorder.length === 0}>
            <ShoppingCart className="h-4 w-4 mr-1" />{t("reorder.selectAllLow")} ({needsReorder.length})
          </Button>
          <Button onClick={openConfirm} className="gradient-primary text-white" disabled={selected.size === 0}>
            <Check className="h-4 w-4 mr-1" />{t("reorder.reorder")} ({selected.size})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="stat-card-hover"><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-destructive">{items.filter((i) => i.quantity_on_hand <= 0).length}</p><p className="text-xs text-muted-foreground">{t("reorder.outOfStock")}</p></CardContent></Card>
        <Card className="stat-card-hover"><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-warning">{needsReorder.length}</p><p className="text-xs text-muted-foreground">{t("reorder.needsReorder")}</p></CardContent></Card>
        <Card className="stat-card-hover"><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-primary">{selected.size}</p><p className="text-xs text-muted-foreground">{t("reorder.selected")}</p></CardContent></Card>
        <Card className="stat-card-hover"><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-success">{Array.from(selected).reduce((sum, id) => { const item = items.find((i) => i.id === id); return sum + (item ? getReorderQty(item) : 0); }, 0)}</p><p className="text-xs text-muted-foreground">{t("reorder.totalUnits")}</p></CardContent></Card>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder={t("reorder.searchItems")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32"><span className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
      ) : allItems.length === 0 ? (
        <Card><CardContent className="p-12 text-center text-muted-foreground"><Package className="h-10 w-10 mx-auto mb-3 opacity-30" /><p className="font-medium">{t("reorder.noItems")}</p></CardContent></Card>
      ) : (
        <>
          <div className="hidden md:block">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>{t("reorder.item")}</TableHead><TableHead>{t("reorder.category")}</TableHead>
                    <TableHead>{t("reorder.onHand")}</TableHead><TableHead>{t("reorder.minLevel")}</TableHead>
                    <TableHead>{t("reorder.status")}</TableHead><TableHead>{t("reorder.reorderQty")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allItems.map((item) => {
                    const isSelected = selected.has(item.id);
                    const needsIt = item.quantity_on_hand <= item.minimum_stock_level;
                    return (
                      <TableRow key={item.id} className={`cursor-pointer transition-colors ${isSelected ? "bg-primary/5" : needsIt ? "bg-destructive/5" : "hover:bg-muted/30"}`} onClick={() => toggleSelect(item.id)}>
                        <TableCell><Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(item.id)} /></TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.category}</TableCell>
                        <TableCell className="font-mono">{item.quantity_on_hand} {item.unit}</TableCell>
                        <TableCell className="font-mono">{item.minimum_stock_level}</TableCell>
                        <TableCell>{statusBadge(item)}</TableCell>
                        <TableCell>
                          {isSelected ? (
                            <Input type="number" min={1} className="w-20 h-8 text-sm" value={getReorderQty(item)} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); setQuantities((prev) => ({ ...prev, [item.id]: parseInt(e.target.value) || 1 })); }} />
                          ) : <span className="text-muted-foreground text-sm">—</span>}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          </div>

          <div className="md:hidden space-y-3">
            {allItems.map((item) => {
              const isSelected = selected.has(item.id);
              const needsIt = item.quantity_on_hand <= item.minimum_stock_level;
              return (
                <Card key={item.id} className={`cursor-pointer transition-all ${isSelected ? "ring-2 ring-primary/50 bg-primary/5" : needsIt ? "bg-destructive/5" : "stat-card-hover"}`} onClick={() => toggleSelect(item.id)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(item.id)} />
                        <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.category}</p></div>
                      </div>
                      {statusBadge(item)}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm ml-9">
                      <div><span className="text-muted-foreground">{t("reorder.onHand")}:</span> {item.quantity_on_hand} {item.unit}</div>
                      <div><span className="text-muted-foreground">{t("reorder.minLevel")}:</span> {item.minimum_stock_level}</div>
                    </div>
                    {isSelected && (
                      <div className="mt-3 ml-9">
                        <Label className="text-xs">{t("reorder.reorderQty")}</Label>
                        <Input type="number" min={1} className="w-24 h-8 text-sm mt-1" value={getReorderQty(item)} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); setQuantities((prev) => ({ ...prev, [item.id]: parseInt(e.target.value) || 1 })); }} />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5 text-primary" />{t("reorder.confirmReorder")}</DialogTitle></DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-auto">
            {items.filter((i) => selected.has(i.id)).map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div><p className="font-medium text-sm">{item.name}</p><p className="text-xs text-muted-foreground">{t("reorder.current")}: {item.quantity_on_hand} {item.unit}</p></div>
                <Badge className="gradient-primary text-white">+{getReorderQty(item)} {item.unit}</Badge>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t">
            <div className="flex justify-between text-sm mb-3"><span className="text-muted-foreground">{t("reorder.totalItems")}</span><span className="font-bold">{selected.size}</span></div>
            <div className="flex justify-between text-sm mb-4"><span className="text-muted-foreground">{t("reorder.totalUnitsLabel")}</span><span className="font-bold">{Array.from(selected).reduce((sum, id) => { const item = items.find((i) => i.id === id); return sum + (item ? getReorderQty(item) : 0); }, 0)}</span></div>
            <Button className="w-full gradient-primary text-white" onClick={submitReorder} disabled={submitting}>
              {submitting ? (<span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{t("reorder.processing")}</span>) : (<><Check className="h-4 w-4 mr-1" />{t("reorder.confirmRestock")}</>)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
