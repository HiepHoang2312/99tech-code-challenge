import { useState, useEffect } from "react";
import type { PriceEntry, Token } from "../types";

const PRICES_URL = "https://interview.switcheo.com/prices.json";
const ICON_BASE =
  "https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens";

function getIconUrl(currency: string): string {
  return `${ICON_BASE}/${currency}.svg`;
}

/**
 * Fetches token prices and deduplicates by keeping the most-recent entry
 * per currency. Returns a ready-to-use list of Token objects.
 */
export function usePrices(): {
  tokens: Token[];
  loading: boolean;
  error: string | null;
} {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPrices() {
      try {
        const res = await fetch(PRICES_URL, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data: PriceEntry[] = await res.json();

        // Keep only the latest entry per currency
        const latestMap = new Map<string, PriceEntry>();
        for (const entry of data) {
          const existing = latestMap.get(entry.currency);
          if (!existing || new Date(entry.date) > new Date(existing.date)) {
            latestMap.set(entry.currency, entry);
          }
        }

        const result: Token[] = Array.from(latestMap.values())
          .filter((e) => e.price > 0)
          .sort((a, b) => a.currency.localeCompare(b.currency))
          .map((e) => ({
            currency: e.currency,
            price: e.price,
            iconUrl: getIconUrl(e.currency),
          }));

        setTokens(result);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Failed to load token prices. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchPrices();
    return () => controller.abort();
  }, []);

  return { tokens, loading, error };
}
