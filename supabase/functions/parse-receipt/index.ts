// Supabase Edge Function: parse a receipt photo with a Together AI vision model.
//
// The browser can't call Together AI directly without exposing the API key,
// so this function holds the key and returns the structured receipt. The
// browser then saves the bill to the database with the public anon key, the
// same way manual entry does.
//
// Secrets (set with `supabase secrets set ...`):
//   TOGETHER_API_KEY  required
//   TOGETHER_MODEL    optional, defaults to DEFAULT_MODEL below

import { z } from "npm:zod@3.24.4";
import { parseText } from "../_shared/text-parser.ts";

const DEFAULT_MODEL = "meta-llama/Llama-Vision-Free";
const MAX_ATTEMPTS = 3;
// Base64 data URLs are ~4/3 the size of the image; cap uploads around 7.5MB.
const MAX_IMAGE_LENGTH = 10_000_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const receiptSchema = z.object({
  restaurant: z.string().nullish(),
  date: z.string().nullish(),
  time: z.string().nullish(),
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        price: z.number(),
      })
    )
    .min(1),
  subtotal: z.number().nullish(),
  tax: z.number().nullish(),
  tip: z.number().nullish(),
  total: z.number().nullish(),
});

const prompt = `
You are a receipt parsing expert. Extract the following information from the receipt image and return it in a structured format:

RESTAURANT: [restaurant name]
DATE: [date]
TIME: [time]
ITEMS:
[item name]|$[price]
[item name]|$[price]
[item name]|$[price]
END_ITEMS
SUBTOTAL: $[amount]
TAX: $[amount]
TIP: $[amount]
TOTAL: $[amount]

Rules:
1. Use all caps for section headers followed by a colon
2. Use pipe (|) as delimiter between item name and price
3. Include the dollar sign ($) before all prices
4. List all items with their prices, one per line
5. Use END_ITEMS to mark the end of the items list
6. Keep the format consistent with the example above
7. Capture tax amount and tip amount otherwise return null
8. Ensure all numerical values are accurate
9. Do not use markdown formatting
10. Tip is also called gratuity
`;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function extractReceiptText(
  apiKey: string,
  model: string,
  image: string
): Promise<string | null> {
  const response = await fetch("https://api.together.xyz/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: image } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Together AI request failed (${response.status}): ${await response.text()}`
    );
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const apiKey = Deno.env.get("TOGETHER_API_KEY");
  if (!apiKey) {
    console.error("TOGETHER_API_KEY is not set");
    return json({ error: "Receipt parsing is not configured" }, 500);
  }
  const model = Deno.env.get("TOGETHER_MODEL") || DEFAULT_MODEL;

  let image: unknown;
  try {
    ({ image } = await req.json());
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    return json({ error: "Expected `image` to be an image data URL" }, 400);
  }
  if (image.length > MAX_IMAGE_LENGTH) {
    return json({ error: "Image is too large" }, 413);
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const text = await extractReceiptText(apiKey, model, image);
      if (!text) {
        throw new Error("Model returned no content");
      }
      const parsed = receiptSchema.safeParse(parseText(text));
      if (!parsed.success) {
        throw new Error(`Could not parse model output: ${parsed.error.message}`);
      }
      return json({ receipt: parsed.data });
    } catch (error) {
      console.error(`parse-receipt attempt ${attempt} failed:`, error);
    }
  }

  return json({ error: "Failed to parse receipt. Please try again." }, 502);
});
