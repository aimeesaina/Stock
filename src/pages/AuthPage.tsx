import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package, Mail, Lock, ArrowRight, Sparkles, ShieldCheck, HardHat } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageContext";

export default function AuthPage({
  onAuth,
}: {
  onAuth: (email: string, password: string, isSignUp: boolean, role: "manager" | "worker") => Promise<void>;
}) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"manager" | "worker">("worker");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onAuth(email, password, isSignUp, role);
      if (isSignUp) {
        toast({ title: t("auth.accountCreated"), description: t("auth.checkEmail") });
      }
    } catch (err: any) {
      toast({ title: t("common.error"), description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 gradient-primary relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full border-2 border-white/30" />
          <div className="absolute bottom-32 right-16 w-48 h-48 rounded-full border-2 border-white/20" />
          <div className="absolute top-1/2 left-1/3 w-32 h-32 rounded-full border border-white/10" />
          <div className="absolute top-40 right-40 w-20 h-20 rounded-full bg-white/5" />
          <div className="absolute bottom-60 left-40 w-16 h-16 rounded-full bg-white/5" />
        </div>
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-sm">
              <Package className="h-8 w-8" />
            </div>
            <span className="text-3xl font-bold tracking-tight">StockPro</span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight mb-4">
            {t("auth.smartInventory")}<br />{t("auth.managementMade")}<br />
            <span className="opacity-80">{t("auth.effortless")}</span>
          </h1>
          <p className="text-lg text-white/70 max-w-md leading-relaxed">
            {t("auth.trackStock")}
          </p>
          <div className="mt-10 flex items-center gap-6">
            <div className="flex items-center gap-2 text-white/60 text-sm">
              <Sparkles className="h-4 w-4" />
              <span>{t("auth.aiPowered")}</span>
            </div>
            <div className="w-px h-4 bg-white/20" />
            <div className="text-white/60 text-sm">{t("auth.realtime")}</div>
            <div className="w-px h-4 bg-white/20" />
            <div className="text-white/60 text-sm">{t("auth.roleBased")}</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-background">
        <div className="flex justify-end p-4">
          <LanguageSwitcher />
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
              <div className="p-2 rounded-xl gradient-primary">
                <Package className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold gradient-text">StockPro</span>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground">
                {isSignUp ? t("auth.createAccount") : t("auth.welcomeBack")}
              </h2>
              <p className="text-muted-foreground mt-1">
                {isSignUp ? t("auth.startManaging") : t("auth.signInContinue")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">{t("auth.email")}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="pl-10 h-11" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">{t("auth.password")}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-10 h-11" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">{t("auth.role")}</Label>
                  <RadioGroup
                    value={role}
                    onValueChange={(v) => setRole(v as "manager" | "worker")}
                    className="grid grid-cols-2 gap-3"
                  >
                    <label
                      htmlFor="role-worker"
                      className={`flex flex-col gap-1 rounded-lg border p-3 cursor-pointer transition-all ${
                        role === "worker" ? "border-primary bg-primary/5" : "border-input hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <HardHat className="h-4 w-4 text-primary" />
                          <span className="font-semibold text-sm">{t("auth.roleWorker")}</span>
                        </div>
                        <RadioGroupItem value="worker" id="role-worker" />
                      </div>
                      <span className="text-xs text-muted-foreground">{t("auth.roleWorkerDesc")}</span>
                    </label>
                    <label
                      htmlFor="role-manager"
                      className={`flex flex-col gap-1 rounded-lg border p-3 cursor-pointer transition-all ${
                        role === "manager" ? "border-primary bg-primary/5" : "border-input hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-primary" />
                          <span className="font-semibold text-sm">{t("auth.roleManager")}</span>
                        </div>
                        <RadioGroupItem value="manager" id="role-manager" />
                      </div>
                      <span className="text-xs text-muted-foreground">{t("auth.roleManagerDesc")}</span>
                    </label>
                  </RadioGroup>
                </div>
              <Button type="submit" className="w-full h-11 gradient-primary text-white font-semibold" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t("auth.pleaseWait")}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {isSignUp ? t("auth.createAccountBtn") : t("auth.signIn")}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {isSignUp ? t("auth.alreadyHaveAccount") : t("auth.dontHaveAccount")}{" "}
              <button className="text-primary hover:underline font-semibold" onClick={() => setIsSignUp(!isSignUp)}>
                {isSignUp ? t("auth.signIn") : t("auth.signUp")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
