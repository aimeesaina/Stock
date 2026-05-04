import { AlertTriangle, Clock, PackageX, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStockItems } from "@/hooks/useStockItems";
import { useLanguage } from "@/i18n/LanguageContext";

export default function AlertsPage() {
  const { data: items = [], isLoading } = useStockItems();
  const { t } = useLanguage();

  const expired = items.filter((i) => i.expiry_date && new Date(i.expiry_date) < new Date());
  const lowStock = items.filter((i) => i.status === "low_stock");
  const outOfStock = items.filter((i) => i.status === "out_of_stock");

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <span className="h-5 w-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );

  const hasAlerts = expired.length > 0 || lowStock.length > 0 || outOfStock.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("alerts.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("alerts.subtitle")}</p>
      </div>

      {!hasAlerts && (
        <Card className="border-success/20">
          <CardContent className="p-8 text-center">
            <ShieldCheck className="h-12 w-12 mx-auto mb-3 text-success" />
            <p className="font-semibold text-lg">{t("alerts.allClear")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("alerts.allClearDesc")}</p>
          </CardContent>
        </Card>
      )}

      {outOfStock.length > 0 && (
        <Card className="border-destructive/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-destructive/10">
                <PackageX className="h-4 w-4 text-destructive" />
              </div>
              {t("alerts.outOfStock")}
              <Badge variant="destructive" className="ml-auto">{outOfStock.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {outOfStock.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 px-3 text-sm rounded-lg bg-destructive/5">
                <span className="font-medium">{item.name}</span>
                <Badge variant="destructive">{t("alerts.outOfStock")}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {expired.length > 0 && (
        <Card className="border-destructive/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-destructive/10">
                <Clock className="h-4 w-4 text-destructive" />
              </div>
              {t("alerts.expired")}
              <Badge variant="destructive" className="ml-auto">{expired.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {expired.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 px-3 text-sm rounded-lg bg-destructive/5">
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">{new Date(item.expiry_date!).toLocaleDateString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {lowStock.length > 0 && (
        <Card className="border-warning/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-warning/10">
                <AlertTriangle className="h-4 w-4 text-warning" />
              </div>
              {t("alerts.lowStock")}
              <Badge variant="outline" className="ml-auto border-warning/30 text-warning">{lowStock.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStock.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2 px-3 text-sm rounded-lg bg-warning/5">
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground font-mono">{item.quantity_on_hand} / {item.minimum_stock_level}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
