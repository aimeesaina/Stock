import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowUpFromLine, Plus, PackageOpen } from "lucide-react";
import { useStockItems } from "@/hooks/useStockItems";
import { useStockTransactions, useCreateTransaction } from "@/hooks/useStockTransactions";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";

export default function IssuedPage() {
  const { data: items = [] } = useStockItems();
  const { data: transactions = [], isLoading } = useStockTransactions();
  const createTx = useCreateTransaction();
  const { toast } = useToast();
  const { t } = useLanguage();

  const issued = transactions.filter((t) => t.transaction_type === "issued");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ stock_item_id: "", quantity: 0, reference: "", notes: "" });

  const handleSubmit = async () => {
    if (!form.stock_item_id || form.quantity <= 0) {
      toast({ title: t("common.pleaseSelectItem"), variant: "destructive" });
      return;
    }
    try {
      await createTx.mutateAsync({ ...form, transaction_type: "issued", reference: form.reference || null, notes: form.notes || null });
      toast({ title: t("issued.success") });
      setDialogOpen(false);
      setForm({ stock_item_id: "", quantity: 0, reference: "", notes: "" });
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("issued.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("issued.subtitle")}</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="gradient-primary text-white">
          <Plus className="h-4 w-4 mr-1" /> {t("issued.issueStock")}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <span className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {issued.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center text-muted-foreground">
                <PackageOpen className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">{t("issued.noTransactions")}</p>
                <p className="text-xs mt-1">{t("issued.clickIssue")}</p>
              </CardContent>
            </Card>
          )}
          {issued.map((tx: any) => (
            <Card key={tx.id} className="stat-card-hover">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-destructive/10">
                    <ArrowUpFromLine className="h-4 w-4 text-destructive" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{tx.stock_items?.name || "Unknown Item"}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(tx.created_at).toLocaleString()}
                      {tx.reference && ` · ${tx.reference}`}
                    </p>
                  </div>
                </div>
                <span className="text-lg font-bold text-destructive">-{tx.quantity}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("issued.issueStock")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("issued.selectItem")}</Label>
              <Select value={form.stock_item_id} onValueChange={(v) => setForm({ ...form, stock_item_id: v })}>
                <SelectTrigger><SelectValue placeholder={t("issued.chooseItem")} /></SelectTrigger>
                <SelectContent>{items.map((item) => <SelectItem key={item.id} value={item.id}>{item.name} ({item.quantity_on_hand} {t("issued.available")})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("issued.quantity")}</Label>
              <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>{t("issued.reference")}</Label>
              <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            </div>
            <Button className="w-full gradient-primary text-white" onClick={handleSubmit}>{t("issued.confirmIssue")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
