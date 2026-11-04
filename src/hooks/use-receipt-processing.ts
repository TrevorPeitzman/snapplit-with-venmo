import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBill, parseReceiptImage, splitUrl } from "@/lib/bills";

export function useReceiptProcessing() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processReceipt = async (base64Image: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const receipt = await parseReceiptImage(base64Image);
      const transactionId = await createBill({
        restaurant: receipt.restaurant,
        tax: receipt.tax,
        tip: receipt.tip,
        total: receipt.total,
        items: receipt.items,
      });
      router.push(splitUrl(transactionId));
    } catch (error) {
      console.error("Error processing receipt:", error);
      setError(
        error instanceof Error && error.message
          ? error.message
          : "Failed to parse receipt"
      );
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    error,
    processReceipt,
  };
}
