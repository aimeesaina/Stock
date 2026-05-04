import { useState } from "react";
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useStockItems, useCreateStockItem, useUpdateStockItem, useDeleteStockItem, type StockItem } from "@/hooks/useStockItems";
import { useUserRole } from "@/hooks/useUserRole";
import { useLanguage } from "@/i18n/LanguageContext";

const statusColors: Record<string, string> = {
  in_stock: "bg-success/10 text-success border-success/20",
  low_stock: "bg-warning/10 text-warning border-warning/20",
  out_of_stock: "bg-destructive/10 text-destructive border-destructive/20",
  expired: "bg-destructive/10 text-destructive border-destructive/20",
};

const emptyItem = { name: "", category: "General", unit: "pcs", quantity_on_hand: 0, minimum_stock_level: 0, expiry_date: "", notes: "" };

export default function StockItems() {
  const { data: items = [], isLoading } = useStockItems();
  const createMutation = useCreateStockItem();
  const updateMutation = useUpdateStockItem();
  const deleteMutation = useDeleteStockItem();
  const { toast } = useToast();
  const { isManager } = useUserRole();
  const { t } = useLanguage();

  const statusLabels: Record<string, string> = {
    in_stock: t("stock.statusInStock"),
    low_stock: t("stock.statusLowStock"),
    out_of_stock: t("stock.statusOutOfStock"),
    expired: t("stock.statusExpired"),
  };

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StockItem | null>(null);
  const [form, setForm] = useState(emptyItem);

  const filtered = items.filter(
    (i) => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => { setEditing(null); setForm(emptyItem); setDialogOpen(true); };
  const openEdit = (item: StockItem) => {
    setEditing(item);
    setForm({ name: item.name, category: item.category, unit: item.unit, quantity_on_hand: item.quantity_on_hand, minimum_stock_level: item.minimum_stock_level, expiry_date: item.expiry_date || "", notes: item.notes || "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const payload = { ...form, expiry_date: form.expiry_date || null, notes: form.notes || null };
      if (editing) { await updateMutation.mutateAsync({ id: editing.id, ...payload }); toast({ title: t("stock.itemUpdated") }); }
      else { await createMutation.mutateAsync(payload); toast({ title: t("stock.itemCreated") }); }
      setDialogOpen(false);
    } catch (err: any) { toast({ title: t("common.error"), description: err.message, variant: "destructive" }); }
  };

  const handleDelete = async (id: string) => {
    try { await deleteMutation.mutateAsync(id); toast({ title: t("stock.itemDeleted") }); }
    catch (err: any) { toast({ title: t("common.error"), description: err.message, variant: "destructive" }); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("stock.title")}</h1>
          <p className="text-muted-foreground text-sm">{t("stock.subtitle")}</p>
        </div>
        <Button onClick={openCreate} className="gradient-primary text-white">
          <Plus className="h-4 w-4 mr-1" /> {t("stock.addItem")}
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder={t("stock.searchItems")} className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <span className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Package className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">{t("stock.noItems")}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="hidden md:block">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("stock.name")}</TableHead><TableHead>{t("stock.category")}</TableHead><TableHead>{t("stock.onHand")}</TableHead>
                    <TableHead>{t("stock.minLevel")}</TableHead><TableHead>{t("stock.expiry")}</TableHead><TableHead>{t("stock.status")}</TableHead>
                    <TableHead className="w-24">{t("stock.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground">{item.category}</TableCell>
                      <TableCell className="font-mono">{item.quantity_on_hand} {item.unit}</TableCell>
                      <TableCell className="font-mono">{item.minimum_stock_level}</TableCell>
                      <TableCell>{item.expiry_date ? new Date(item.expiry_date).toLocaleDateString() : "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[item.status]}>{statusLabels[item.status] || item.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /></Button>
                          {isManager && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(item.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>

          <div className="md:hidden space-y-3">
            {filtered.map((item) => (
              <Card key={item.id} className="stat-card-hover">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.category}</p>
                    </div>
                    <Badge variant="outline" className={statusColors[item.status]}>{statusLabels[item.status] || item.status}</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">{t("stock.onHand")}:</span> {item.quantity_on_hand} {item.unit}</div>
                    <div><span className="text-muted-foreground">{t("stock.minLevel")}:</span> {item.minimum_stock_level}</div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(item)}><Pencil className="h-3 w-3 mr-1" /> {t("stock.edit")}</Button>
                    {isManager && <Button variant="outline" size="sm" onClick={() => handleDelete(item.id)}><Trash2 className="h-3 w-3 mr-1" /> {t("stock.delete")}</Button>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? t("stock.editItem") : t("stock.addNewItem")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>{t("stock.name")}</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("stock.category")}</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="space-y-2"><Label>{t("stock.unit")}</Label><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>{t("stock.qtyOnHand")}</Label><Input type="number" value={form.quantity_on_hand} onChange={(e) => setForm({ ...form, quantity_on_hand: parseInt(e.target.value) || 0 })} /></div>
              <div className="space-y-2"><Label>{t("stock.minStockLevel")}</Label><Input type="number" value={form.minimum_stock_level} onChange={(e) => setForm({ ...form, minimum_stock_level: parseInt(e.target.value) || 0 })} /></div>
            </div>
            <div className="space-y-2"><Label>{t("stock.expiryDate")}</Label><Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} /></div>
            <div className="space-y-2"><Label>{t("stock.notes")}</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <Button className="w-full gradient-primary text-white" onClick={handleSave}>{editing ? t("stock.update") : t("stock.create")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
