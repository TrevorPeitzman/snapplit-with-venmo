"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import NotFound from "@/app/not-found";
import { FullPageLoading } from "@/components/full-page-loading";
import { fetchTransaction } from "@/lib/bills";
import { Transaction } from "@/types/split-bill";
import SplitBillClient from "./split-table-client";

const idSchema = z.string().uuid();

type LoadState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ready"; transaction: Transaction };

function SplitBillLoader() {
  const id = useSearchParams().get("id");
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!idSchema.safeParse(id).success) {
      setState({ status: "not-found" });
      return;
    }

    let cancelled = false;
    setState({ status: "loading" });
    fetchTransaction(id as string)
      .then((transaction) => {
        if (cancelled) return;
        setState(
          transaction ? { status: "ready", transaction } : { status: "not-found" }
        );
      })
      .catch((error) => {
        console.error("Error loading bill:", error);
        if (!cancelled) setState({ status: "error" });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  switch (state.status) {
    case "loading":
      return <FullPageLoading message="Loading bill..." />;
    case "not-found":
      return <NotFound />;
    case "error":
      return (
        <div className="min-h-screen flex items-center justify-center px-4 text-center text-slate-300">
          Couldn&apos;t load this bill. Check your connection and refresh the
          page.
        </div>
      );
    case "ready":
      return (
        <SplitBillClient
          key={state.transaction.id}
          transaction={state.transaction}
        />
      );
  }
}

export default function SplitBillPage() {
  return (
    <Suspense fallback={<FullPageLoading message="Loading bill..." />}>
      <SplitBillLoader />
    </Suspense>
  );
}
