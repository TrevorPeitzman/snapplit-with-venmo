export interface VenmoLinkPayload {
  handle?: string;
  amountCents: number;
  note: string;
  txn: "pay" | "charge";
  audience?: "private" | "friends" | "public";
}

export interface VenmoLinkResult {
  url: string | null;
  method: "universal_link" | "custom_scheme" | "fallback_none";
  warning?: string;
}

export function buildVenmoLink(payload: VenmoLinkPayload): VenmoLinkResult {
  if (!payload.handle) {
    return {
      url: null,
      method: "fallback_none",
      warning: "No Venmo handle provided. Use copy or share to settle.",
    };
  }

  const handle = payload.handle.replace(/^@/, "");
  const amount = (payload.amountCents / 100).toFixed(2);
  const encodedNote = encodeURIComponent(payload.note);
  const audience = payload.audience ?? "private";

  // Universal link — best-effort; behavior varies by Venmo app version.
  const url = `https://venmo.com/${handle}?txn=${payload.txn}&amount=${amount}&note=${encodedNote}&audience=${audience}`;

  return {
    url,
    method: "universal_link",
    warning: "Venmo prefill behavior may vary by app version.",
  };
}

export function buildVenmoNote(opts: {
  restaurant: string;
  hostHandle?: string;
}): string {
  const base = opts.restaurant
    ? `Split for ${opts.restaurant}`
    : "Dinner split";
  if (opts.hostHandle) {
    const handle = opts.hostHandle.replace(/^@/, "");
    return `${base} via @${handle}`;
  }
  return base;
}

export function buildFallbackText(opts: {
  personName: string;
  amountDollars: string;
  restaurant: string;
  hostHandle?: string;
  note: string;
}): string {
  let text = `${opts.personName} owes $${opts.amountDollars}`;
  if (opts.restaurant) text += ` for ${opts.restaurant}`;
  if (opts.hostHandle) {
    const handle = opts.hostHandle.replace(/^@/, "");
    text += `. Venmo @${handle}`;
  }
  text += `. Note: ${opts.note}`;
  return text;
}
