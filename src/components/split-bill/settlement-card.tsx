"use client";

import { useState } from "react";
import {
  ExternalLink,
  Copy,
  Share2,
  Check,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildVenmoLink, buildVenmoNote, buildFallbackText } from "@/lib/venmo";

interface SettlementCardProps {
  personName: string;
  amountCents: number;
  restaurant: string;
  hostVenmoHandle?: string;
  participantVenmoHandle?: string;
}

export function SettlementCard({
  personName,
  amountCents,
  restaurant,
  hostVenmoHandle,
  participantVenmoHandle,
}: SettlementCardProps) {
  const [paid, setPaid] = useState(false);
  const [copiedField, setCopiedField] = useState<"amount" | "note" | "text" | null>(null);

  const amountDollars = (amountCents / 100).toFixed(2);
  const note = buildVenmoNote({ restaurant, hostHandle: hostVenmoHandle });

  // Participant pays the host (most common flow)
  const venmoResult = buildVenmoLink({
    handle: hostVenmoHandle,
    amountCents,
    note,
    txn: "pay",
    audience: "private",
  });

  const fallbackText = buildFallbackText({
    personName,
    amountDollars,
    restaurant,
    hostHandle: hostVenmoHandle,
    note,
  });

  const copyToClipboard = async (text: string, field: "amount" | "note" | "text") => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: fallbackText });
        return;
      } catch {
        // fall through to clipboard copy
      }
    }
    await copyToClipboard(fallbackText, "text");
  };

  const handleOpenVenmo = () => {
    if (venmoResult.url) {
      window.open(venmoResult.url, "_blank", "noopener,noreferrer");
    }
  };

  if (paid) {
    return (
      <div className="bg-green-900/30 border border-green-700/40 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Check className="h-5 w-5 text-green-400" />
          <span className="font-semibold text-green-300">{personName}</span>
          <span className="text-green-400/70 text-sm">paid ${amountDollars}</span>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setPaid(false)}
          className="text-green-400/60 hover:text-green-300 text-xs"
        >
          Undo
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
            <span className="text-blue-300 font-semibold text-sm">
              {personName.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <div className="font-semibold text-white">{personName}</div>
            {participantVenmoHandle && (
              <div className="text-xs text-slate-400">
                @{participantVenmoHandle.replace(/^@/, "")}
              </div>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-blue-400">
            ${amountDollars}
          </div>
          {hostVenmoHandle && (
            <div className="text-xs text-slate-400">
              → @{hostVenmoHandle.replace(/^@/, "")}
            </div>
          )}
        </div>
      </div>

      {/* Note */}
      <div className="bg-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-400">
        <span className="text-slate-500">Note: </span>
        <span className="text-slate-300">{note}</span>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2">
        {/* Open Venmo */}
        <Button
          onClick={handleOpenVenmo}
          disabled={!venmoResult.url}
          className="bg-[#008CFF] hover:bg-[#007AE0] text-white font-semibold rounded-lg h-11 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition-all col-span-2"
        >
          <ExternalLink className="h-4 w-4" />
          {venmoResult.url ? "Open Venmo" : "No Venmo handle set"}
        </Button>

        {/* Copy amount */}
        <Button
          onClick={() => copyToClipboard(`$${amountDollars}`, "amount")}
          variant="outline"
          className="border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 hover:text-white h-11 rounded-lg flex items-center justify-center gap-1.5 text-sm transition-all"
        >
          {copiedField === "amount" ? (
            <Check className="h-4 w-4 text-green-400" />
          ) : (
            <DollarSign className="h-4 w-4" />
          )}
          {copiedField === "amount" ? "Copied!" : "Copy amount"}
        </Button>

        {/* Copy note */}
        <Button
          onClick={() => copyToClipboard(note, "note")}
          variant="outline"
          className="border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 hover:text-white h-11 rounded-lg flex items-center justify-center gap-1.5 text-sm transition-all"
        >
          {copiedField === "note" ? (
            <Check className="h-4 w-4 text-green-400" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {copiedField === "note" ? "Copied!" : "Copy note"}
        </Button>

        {/* Share request */}
        <Button
          onClick={handleShare}
          variant="outline"
          className="border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 hover:text-white h-11 rounded-lg flex items-center justify-center gap-1.5 text-sm transition-all"
        >
          {copiedField === "text" ? (
            <Check className="h-4 w-4 text-green-400" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
          {copiedField === "text" ? "Copied!" : "Share request"}
        </Button>

        {/* Mark paid */}
        <Button
          onClick={() => setPaid(true)}
          variant="outline"
          className="border-green-700/50 bg-green-900/20 text-green-400 hover:bg-green-900/40 hover:text-green-300 h-11 rounded-lg flex items-center justify-center gap-1.5 text-sm transition-all"
        >
          <Check className="h-4 w-4" />
          Mark paid
        </Button>
      </div>

      {/* Venmo best-effort warning */}
      {venmoResult.url && venmoResult.warning && (
        <p className="text-xs text-slate-500 text-center">
          Venmo prefill is best-effort and may vary by app version.
        </p>
      )}
    </div>
  );
}
