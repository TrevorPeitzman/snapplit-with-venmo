// Shared between the `parse-receipt` Edge Function (Deno) and the Next.js app.
// Keep this file dependency-free so both runtimes can import it.

export interface ReceiptItem {
  name: string | null;
  price: number | null;
}

export interface Receipt {
  restaurant: string | null;
  date: string | null;
  time: string | null;
  items: ReceiptItem[] | null;
  subtotal: number | null;
  tax: number | null;
  tip: number | null;
  total: number | null;
}

function valueAfterColon(line: string): string {
  const index = line.indexOf(":");
  return index === -1 ? "" : line.slice(index + 1).trim();
}

function parseAmount(value: string): number | null {
  const amount = parseFloat(value.replace(/[$,]/g, ""));
  return Number.isFinite(amount) ? amount : null;
}

function parseString(value: string): string | null {
  return value && value.toUpperCase() !== "N/A" ? value : null;
}

export function parseText(text: string): Receipt {
  const receipt: Receipt = {
    restaurant: null,
    date: null,
    time: null,
    items: null,
    subtotal: null,
    tax: null,
    tip: null,
    total: null,
  };

  let isItemsSection = false;
  const items: ReceiptItem[] = [];

  const lines = text.split("\n").map((line) => line.trim());
  for (const line of lines) {
    if (line.startsWith("RESTAURANT:")) {
      receipt.restaurant = parseString(valueAfterColon(line));
    } else if (line.startsWith("DATE:")) {
      receipt.date = parseString(valueAfterColon(line));
    } else if (line.startsWith("TIME:")) {
      receipt.time = parseString(valueAfterColon(line));
    } else if (line.startsWith("ITEMS:")) {
      isItemsSection = true;
    } else if (line.startsWith("END_ITEMS")) {
      isItemsSection = false;
    } else if (line.startsWith("SUBTOTAL:")) {
      receipt.subtotal = parseAmount(valueAfterColon(line));
    } else if (line.startsWith("TAX:")) {
      receipt.tax = parseAmount(valueAfterColon(line));
    } else if (line.startsWith("TIP:")) {
      receipt.tip = parseAmount(valueAfterColon(line));
    } else if (line.startsWith("TOTAL:")) {
      receipt.total = parseAmount(valueAfterColon(line));
    } else if (isItemsSection && line.includes("|")) {
      const [name, price] = line.split("|");
      items.push({
        name: name.trim(),
        price: parseAmount(price.trim()),
      });
    }
  }
  receipt.items = items;
  return receipt;
}
