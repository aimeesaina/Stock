import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type StockTransaction = Tables<"stock_transactions">;
export type StockTransactionInsert = TablesInsert<"stock_transactions">;

export function useStockTransactions(stockItemId?: string) {
  return useQuery({
    queryKey: ["stock_transactions", stockItemId],
    queryFn: async () => {
      let query = supabase
        .from("stock_transactions")
        .select("*, stock_items(name)")
        .order("created_at", { ascending: false });
      if (stockItemId) query = query.eq("stock_item_id", stockItemId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tx: StockTransactionInsert) => {
      const { data, error } = await supabase
        .from("stock_transactions")
        .insert(tx)
        .select()
        .single();
      if (error) throw error;

      // Update stock item quantities
      const { data: item } = await supabase
        .from("stock_items")
        .select("*")
        .eq("id", tx.stock_item_id)
        .single();

      if (item) {
        let updates: Record<string, number> = {};
        if (tx.transaction_type === "received") {
          updates = {
            quantity_received: item.quantity_received + tx.quantity,
            quantity_on_hand: item.quantity_on_hand + tx.quantity,
          };
        } else if (tx.transaction_type === "issued") {
          updates = {
            quantity_issued: item.quantity_issued + tx.quantity,
            quantity_on_hand: Math.max(0, item.quantity_on_hand - tx.quantity),
          };
        }

        const newOnHand = updates.quantity_on_hand ?? item.quantity_on_hand;
        const status = newOnHand <= 0
          ? "out_of_stock"
          : newOnHand <= item.minimum_stock_level
          ? "low_stock"
          : "in_stock";

        await supabase
          .from("stock_items")
          .update({ ...updates, status })
          .eq("id", tx.stock_item_id);
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock_items"] });
      qc.invalidateQueries({ queryKey: ["stock_transactions"] });
    },
  });
}
