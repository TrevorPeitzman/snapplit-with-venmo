import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Transaction } from "@/types/split-bill";

export interface NewBill {
  restaurant?: string | null;
  tax?: number | null;
  tip?: number | null;
  total?: number | null;
  items: { name: string; price: number }[];
  participants?: { name: string }[];
}

/** Receipt returned by the `parse-receipt` Supabase Edge Function. */
export interface ParsedReceipt {
  restaurant?: string | null;
  items: { name: string; price: number }[];
  subtotal?: number | null;
  tax?: number | null;
  tip?: number | null;
  total?: number | null;
}

export function splitUrl(transactionId: string) {
  return `/split?id=${encodeURIComponent(transactionId)}`;
}

/** Saves a bill and its items/participants. Returns the new transaction id. */
export async function createBill(bill: NewBill): Promise<string> {
  const { data: transaction, error: transactionError } = await supabase
    .from("transactions")
    .insert({
      restaurant: bill.restaurant,
      tax: bill.tax ?? 0,
      tip: bill.tip ?? 0,
      total_amount: bill.total ?? null,
      status: "active",
    })
    .select("id")
    .single();

  if (transactionError) throw transactionError;

  if (bill.items.length > 0) {
    const { error: itemsError } = await supabase.from("line_items").insert(
      bill.items.map((item) => ({
        transaction_id: transaction.id,
        description: item.name,
        amount: item.price,
        quantity: 1,
      }))
    );
    if (itemsError) throw itemsError;
  }

  if (bill.participants && bill.participants.length > 0) {
    const { error: participantsError } = await supabase
      .from("participants")
      .insert(
        bill.participants.map((participant) => ({
          transaction_id: transaction.id,
          name: participant.name,
        }))
      );
    if (participantsError) throw participantsError;
  }

  return transaction.id;
}

/** Sends a receipt photo (data URL) to the Edge Function for parsing. */
export async function parseReceiptImage(image: string): Promise<ParsedReceipt> {
  const { data, error } = await supabase.functions.invoke<{
    receipt?: ParsedReceipt;
    error?: string;
  }>("parse-receipt", { body: { image } });

  if (error) {
    // Non-2xx responses carry the function's JSON error body in `context`.
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      if (body?.error) throw new Error(body.error);
    }
    throw error;
  }
  if (!data?.receipt) {
    throw new Error(data?.error || "Failed to parse receipt");
  }
  return data.receipt;
}

interface TransactionRow {
  id: string;
  created_at: string | null;
  restaurant: string | null;
  tax: string | number | null;
  tip: string | number | null;
  line_items: {
    id: number;
    description: string | null;
    amount: string | number | null;
  }[];
  participants: {
    id: number;
    name: string | null;
    participant_items: {
      line_item_id: number | null;
      is_selected: boolean | null;
    }[];
  }[];
}

/** Loads a bill for the split page, or null if it doesn't exist. */
export async function fetchTransaction(
  transactionId: string
): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `id, created_at, restaurant, tax, tip,
       line_items (id, description, amount),
       participants (id, name, participant_items (line_item_id, is_selected))`
    )
    .eq("id", transactionId)
    .order("id", { referencedTable: "line_items" })
    .order("id", { referencedTable: "participants" })
    .maybeSingle<TransactionRow>();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    restaurant: data.restaurant || "Unknown Restaurant",
    date: (data.created_at ? new Date(data.created_at) : new Date())
      .toLocaleDateString(),
    tax: Number(data.tax || 0),
    tip: Number(data.tip || 0),
    items: data.line_items.map((item) => ({
      id: item.id,
      description: item.description || "Unknown Item",
      amount: Number(item.amount),
    })),
    participants: data.participants.map((participant) => ({
      id: participant.id,
      name: participant.name || "Unknown Person",
      items: participant.participant_items
        .filter((pi) => pi.is_selected && pi.line_item_id !== null)
        .map((pi) => pi.line_item_id as number),
    })),
  };
}
