import { useState, useRef, useEffect, useCallback } from "react";
import { Bot, Send, User, Plus, MessageSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { useStockItems } from "@/hooks/useStockItems";
import { useStockTransactions } from "@/hooks/useStockTransactions";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";

type Message = { role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; messages: Message[]; createdAt: number };

const STORAGE_KEY = "stockpro_ai_conversations";

function loadConversations(): Conversation[] {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return JSON.parse(raw); } catch {} return [];
}
function saveConversations(convos: Conversation[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(convos)); }
function generateTitle(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New Chat";
  const text = firstUser.content.slice(0, 40);
  return text.length < firstUser.content.length ? text + "..." : text;
}

export default function AIAssistant() {
  const { data: items = [] } = useStockItems();
  const { data: transactions = [] } = useStockTransactions();
  const { t } = useLanguage();

  const DEFAULT_MSG: Message = { role: "assistant", content: t("ai.welcome") };

  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(conversations[0]?.id || null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConvo = conversations.find((c) => c.id === activeId);
  const messages = activeConvo?.messages ?? [DEFAULT_MSG];

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { saveConversations(conversations); }, [conversations]);

  const createNewConversation = useCallback(() => {
    const id = crypto.randomUUID();
    const newConvo: Conversation = { id, title: "New Chat", messages: [DEFAULT_MSG], createdAt: Date.now() };
    setConversations((prev) => [newConvo, ...prev]);
    setActiveId(id); setInput("");
  }, [DEFAULT_MSG]);

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => { const updated = prev.filter((c) => c.id !== id); if (activeId === id) setActiveId(updated[0]?.id || null); return updated; });
  }, [activeId]);

  const updateMessages = useCallback((id: string, updater: (msgs: Message[]) => Message[]) => {
    setConversations((prev) => prev.map((c) => { if (c.id !== id) return c; const newMsgs = updater(c.messages); return { ...c, messages: newMsgs, title: generateTitle(newMsgs) }; }));
  }, []);

  const buildStockContext = () => {
    const summary = {
      totalItems: items.length,
      totalOnHand: items.reduce((s, i) => s + i.quantity_on_hand, 0),
      lowStock: items.filter((i) => i.status === "low_stock").map((i) => ({ name: i.name, onHand: i.quantity_on_hand, min: i.minimum_stock_level })),
      outOfStock: items.filter((i) => i.status === "out_of_stock").map((i) => i.name),
      expired: items.filter((i) => i.expiry_date && new Date(i.expiry_date) < new Date()).map((i) => ({ name: i.name, expiry: i.expiry_date })),
      allItems: items.map((i) => ({ name: i.name, category: i.category, onHand: i.quantity_on_hand, received: i.quantity_received, issued: i.quantity_issued, min: i.minimum_stock_level, expiry: i.expiry_date, status: i.status })),
      recentTransactions: transactions.slice(0, 20).map((t: any) => ({ item: t.stock_items?.name, type: t.transaction_type, qty: t.quantity, date: t.created_at })),
    };
    return JSON.stringify(summary);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    let currentId = activeId;
    if (!currentId) {
      const id = crypto.randomUUID();
      const newConvo: Conversation = { id, title: "New Chat", messages: [DEFAULT_MSG], createdAt: Date.now() };
      setConversations((prev) => [newConvo, ...prev]); setActiveId(id); currentId = id;
    }
    const userMsg: Message = { role: "user", content: text };
    updateMessages(currentId, (msgs) => [...msgs, userMsg]);
    setInput(""); setIsLoading(true);
    const allMessages = [...messages, userMsg];
    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stock-ai-chat`;
      const resp = await fetch(CHAT_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify({ messages: allMessages.map((m) => ({ role: m.role, content: m.content })), stockContext: buildStockContext() }) });
      if (!resp.ok) { const errData = await resp.json().catch(() => ({})); throw new Error(errData.error || `Error ${resp.status}`); }
      if (!resp.body) throw new Error("No response body");
      const reader = resp.body.getReader(); const decoder = new TextDecoder(); let assistantSoFar = ""; let textBuffer = "";
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex); textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim(); if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr); const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantSoFar += content; const snapshot = assistantSoFar;
              updateMessages(currentId!, (msgs) => {
                const last = msgs[msgs.length - 1];
                if (last?.role === "assistant" && msgs.length > 1 && msgs[msgs.length - 2]?.role === "user") return msgs.map((m, i) => (i === msgs.length - 1 ? { ...m, content: snapshot } : m));
                return [...msgs, { role: "assistant", content: snapshot }];
              });
            }
          } catch {}
        }
      }
      if (!assistantSoFar) updateMessages(currentId!, (msgs) => [...msgs, { role: "assistant", content: t("ai.noResponse") }]);
    } catch (err: any) { updateMessages(currentId!, (msgs) => [...msgs, { role: "assistant", content: `${t("ai.error")} ${err.message}` }]); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] md:h-[calc(100vh-5rem)] gap-0 -m-4 md:-m-6">
      <div className={cn("border-r bg-card flex flex-col transition-all duration-300 shrink-0", sidebarOpen ? "w-64" : "w-0 overflow-hidden border-0")}>
        <div className="p-3 border-b flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t("ai.conversations")}</h3>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={createNewConversation}><Plus className="h-4 w-4" /></Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {conversations.length === 0 && <p className="text-xs text-muted-foreground p-3 text-center">{t("ai.noConversations")}</p>}
            {conversations.map((c) => (
              <div key={c.id} className={cn("flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors group", c.id === activeId ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted")} onClick={() => setActiveId(c.id)}>
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate flex-1">{c.title}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0" onClick={(e) => { e.stopPropagation(); deleteConversation(c.id); }}><Trash2 className="h-3 w-3" /></Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-4 py-3 border-b bg-card/50 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSidebarOpen(!sidebarOpen)}><MessageSquare className="h-4 w-4" /></Button>
          <div>
            <h1 className="text-lg font-bold">{t("ai.title")}</h1>
            <p className="text-xs text-muted-foreground">{t("ai.subtitle")}</p>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
              {msg.role === "assistant" && <div className="h-8 w-8 rounded-xl gradient-primary flex items-center justify-center shrink-0 shadow-sm"><Bot className="h-4 w-4 text-white" /></div>}
              <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm", msg.role === "user" ? "gradient-primary text-white rounded-br-md" : "bg-muted rounded-bl-md")}>
                {msg.role === "assistant" ? <div className="prose prose-sm dark:prose-invert max-w-none"><ReactMarkdown>{msg.content}</ReactMarkdown></div> : msg.content}
              </div>
              {msg.role === "user" && <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><User className="h-4 w-4 text-primary" /></div>}
            </div>
          ))}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3">
              <div className="h-8 w-8 rounded-xl gradient-primary flex items-center justify-center shrink-0"><Bot className="h-4 w-4 text-white animate-pulse" /></div>
              <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-2.5 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t p-3 bg-card/50">
          <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex gap-2">
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("ai.askPlaceholder")} disabled={isLoading} className="rounded-xl" />
            <Button type="submit" size="icon" disabled={isLoading || !input.trim()} className="gradient-primary text-white rounded-xl shrink-0"><Send className="h-4 w-4" /></Button>
          </form>
        </div>
      </div>
    </div>
  );
}
