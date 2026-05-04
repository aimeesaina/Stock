import { Package, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Clock, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStockItems } from "@/hooks/useStockItems";
import { useLanguage } from "@/i18n/LanguageContext";

export default function Dashboard() {
  const { data: items = [], isLoading } = useStockItems();
  const { t } = useLanguage();

  const totalItems = items.length;
  const totalReceived = items.reduce((s, i) => s + i.quantity_received, 0);
  const totalIssued = items.reduce((s, i) => s + i.quantity_issued, 0);
  const totalOnHand = items.reduce((s, i) => s + i.quantity_on_hand, 0);
  const lowStock = items.filter((i) => i.status === "low_stock" || i.status === "out_of_stock");
  const expired = items.filter((i) => i.expiry_date && new Date(i.expiry_date) < new Date());
  const needsReorder = items.filter((i) => i.quantity_on_hand <= i.minimum_stock_level);

  const stats = [
    { label: t("dash.totalItems"), value: totalItems, icon: Package, gradient: "from-primary/10 to-primary/5", iconColor: "text-primary" },
    { label: t("dash.stockIn"), value: totalReceived, icon: ArrowDownToLine, gradient: "from-success/10 to-success/5", iconColor: "text-success" },
    { label: t("dash.stockOut"), value: totalIssued, icon: ArrowUpFromLine, gradient: "from-warning/10 to-warning/5", iconColor: "text-warning" },
    { label: t("dash.onHand"), value: totalOnHand, icon: TrendingUp, gradient: "from-accent/10 to-accent/5", iconColor: "text-accent" },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground">
          <span className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          {t("dash.loading")}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("dash.title")}</h1>
        <p className="text-muted-foreground text-sm">{t("dash.subtitle")}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="stat-card-hover overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl bg-gradient-to-br ${stat.gradient}`}>
                  <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
                  <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/10 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <p className="text-sm font-medium text-destructive">
            {lowStock.length} {t("dash.needAttention")}
          </p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-destructive/10">
                <Clock className="h-3.5 w-3.5 text-destructive" />
              </div>
              {t("dash.expiredItems")}
              <Badge variant="outline" className="ml-auto text-xs">{expired.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expired.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">✅ {t("dash.noExpired")}</p>
            ) : (
              <div className="space-y-2.5">
                {expired.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/50">
                    <span className="font-medium">{item.name}</span>
                    <Badge variant="destructive" className="text-xs">{new Date(item.expiry_date!).toLocaleDateString()}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-warning/10">
                <AlertTriangle className="h-3.5 w-3.5 text-warning" />
              </div>
              {t("dash.needsReorder")}
              <Badge variant="outline" className="ml-auto text-xs">{needsReorder.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {needsReorder.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">✅ {t("dash.allHealthy")}</p>
            ) : (
              <div className="space-y-2.5">
                {needsReorder.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/50">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{item.quantity_on_hand} / {item.minimum_stock_level}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
