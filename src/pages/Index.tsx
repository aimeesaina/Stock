import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import AppLayout from "@/components/AppLayout";
import AuthPage from "@/pages/AuthPage";
import Dashboard from "@/pages/Dashboard";
import StockItems from "@/pages/StockItems";
import ReceivedPage from "@/pages/ReceivedPage";
import IssuedPage from "@/pages/IssuedPage";
import AlertsPage from "@/pages/AlertsPage";
import AIAssistant from "@/pages/AIAssistant";
import ReportsPage from "@/pages/ReportsPage";
import ReorderPage from "@/pages/ReorderPage";

export default function Index() {
  const { user, loading, signIn, signUp, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        onAuth={async (email, password, isSignUp, role) => {
          if (isSignUp) await signUp(email, password, role);
          else await signIn(email, password);
        }}
      />
    );
  }

  return (
    <AppLayout onSignOut={signOut}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/stock" element={<StockItems />} />
        <Route path="/received" element={<ReceivedPage />} />
        <Route path="/issued" element={<IssuedPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/reorder" element={<ReorderPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/ai-assistant" element={<AIAssistant />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}
