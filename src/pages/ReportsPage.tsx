import { useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useStockItems } from "@/hooks/useStockItems";
import { useStockTransactions } from "@/hooks/useStockTransactions";
import { useLanguage } from "@/i18n/LanguageContext";

const statusColors: Record<string, string> = {
  in_stock: "bg-success/10 text-success border-success/20",
  low_stock: "bg-warning/10 text-warning border-warning/20",
  out_of_stock: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function ReportsPage() {
  const { data: items = [] } = useStockItems();
  const { data: transactions = [] } = useStockTransactions();
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState("summary");
  const { t } = useLanguage();

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<html><head><title>StockPro Report</title><style>body{font-family:'Inter',Arial,sans-serif;padding:24px;color:#1a1a2e;}h1{font-size:20px;margin-bottom:4px;font-weight:700;}.subtitle{color:#64748b;font-size:12px;margin-bottom:20px;}table{width:100%;border-collapse:collapse;font-size:13px;}th,td{border-bottom:1px solid #e2e8f0;padding:8px 12px;text-align:left;}th{background:#f8fafc;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;}.badge{padding:2px 8px;border-radius:6px;font-size:11px;font-weight:500;}.in_stock{background:#dcfce7;color:#166534;}.low_stock{background:#fef3c7;color:#92400e;}.out_of_stock{background:#fecaca;color:#991b1b;}.received{color:#166534;font-weight:600;}.issued{color:#991b1b;font-weight:600;}@media print{body{padding:0;}}</style></head><body>${content.innerHTML}</body></html>`);
    win.document.close();
    win.print();
  };

  const totalReceived = items.reduce((s, i) => s + i.quantity_received, 0);
  const totalIssued = items.reduce((s, i) => s + i.quantity_issued, 0);
  const totalOnHand = items.reduce((s, i) => s + i.quantity_on_hand, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("reports.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("reports.subtitle")}</p>
        </div>
        <Button onClick={handlePrint} className="gradient-primary text-white">
          <Printer className="h-4 w-4 mr-1" /> {t("reports.print")}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="summary">{t("reports.stockSummary")}</TabsTrigger>
          <TabsTrigger value="transactions">{t("reports.transactionHistory")}</TabsTrigger>
        </TabsList>

        <div ref={printRef}>
          <TabsContent value="summary" className="mt-4">
            <div>
              <h1 style={{ fontSize: 20, marginBottom: 4, fontWeight: 700 }}>{t("reports.summaryReport")}</h1>
              <p className="subtitle text-muted-foreground text-sm mb-4">
                {t("reports.generated")}: {new Date().toLocaleString()} · {t("reports.items")}: {items.length} · {t("dash.onHand")}: {totalOnHand} · {t("reports.received")}: {totalReceived} · {t("reports.issued")}: {totalIssued}
              </p>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("stock.name")}</th>
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("stock.category")}</th>
                        <th className="text-right p-3 font-semibold text-xs uppercase tracking-wider">{t("reports.received")}</th>
                        <th className="text-right p-3 font-semibold text-xs uppercase tracking-wider">{t("reports.issued")}</th>
                        <th className="text-right p-3 font-semibold text-xs uppercase tracking-wider">{t("dash.onHand")}</th>
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("stock.status")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id} className="border-b hover:bg-muted/30">
                          <td className="p-3 font-medium">{item.name}</td>
                          <td className="p-3 text-muted-foreground">{item.category}</td>
                          <td className="p-3 text-right font-mono">{item.quantity_received}</td>
                          <td className="p-3 text-right font-mono">{item.quantity_issued}</td>
                          <td className="p-3 text-right font-mono font-semibold">{item.quantity_on_hand}</td>
                          <td className="p-3"><Badge variant="outline" className={statusColors[item.status] || ""}>{item.status.replace("_", " ")}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="mt-4">
            <div>
              <h1 style={{ fontSize: 20, marginBottom: 4, fontWeight: 700 }}>{t("reports.transactionHistory")}</h1>
              <p className="subtitle text-muted-foreground text-sm mb-4">
                {t("reports.generated")}: {new Date().toLocaleString()} · Total: {transactions.length}
              </p>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("reports.date")}</th>
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("reorder.item")}</th>
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("reports.type")}</th>
                        <th className="text-right p-3 font-semibold text-xs uppercase tracking-wider">{t("reports.quantity")}</th>
                        <th className="text-left p-3 font-semibold text-xs uppercase tracking-wider">{t("received.reference")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx: any) => (
                        <tr key={tx.id} className="border-b hover:bg-muted/30">
                          <td className="p-3 text-muted-foreground">{new Date(tx.created_at).toLocaleString()}</td>
                          <td className="p-3 font-medium">{tx.stock_items?.name || "Unknown"}</td>
                          <td className="p-3"><Badge variant={tx.transaction_type === "received" ? "default" : "destructive"}>{tx.transaction_type}</Badge></td>
                          <td className={`p-3 text-right font-mono font-semibold ${tx.transaction_type === "received" ? "text-success" : "text-destructive"}`}>{tx.transaction_type === "received" ? "+" : "-"}{tx.quantity}</td>
                          <td className="p-3 text-muted-foreground">{tx.reference || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
