import { useState, useCallback, useId } from "react";
import type { Token } from "../types";
import { usePrices } from "../hooks/usePrices";
import TokenSelector from "./TokenSelector";
import "./FancyForm.css";

/* ─── Helpers ──────────────────────────────────── */

function formatUsd(value: number): string {
  if (!isFinite(value) || value === 0) return "$0.00";
  if (value < 0.01) return `<$0.01`;
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatAmount(value: number, decimals = 6): string {
  if (!isFinite(value) || value === 0) return "";
  return parseFloat(value.toFixed(decimals)).toString();
}

/* ─── Toast ────────────────────────────────────── */

type ToastState = { type: "success" | "error"; message: string } | null;

function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.type}`} role="alert">
      <span className="toast-icon">
        {toast.type === "success" ? "✓" : "✕"}
      </span>
      <span className="toast-msg">{toast.message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

/* ─── Skeleton ─────────────────────────────────── */

function Skeleton() {
  return (
    <div className="swap-card swap-card--skeleton">
      <div className="skel-line skel-line--title" />
      <div className="skel-block" />
      <div className="skel-block" />
      <div className="skel-line skel-line--btn" />
    </div>
  );
}

/* ─── Main component ───────────────────────────── */

export default function FancyForm() {
  const { tokens, loading, error: fetchError } = usePrices();

  const [fromToken, setFromToken] = useState<Token | null>(null);
  const [toToken, setToToken] = useState<Token | null>(null);
  const [fromAmount, setFromAmount] = useState("");
  const [swapping, setSwapping] = useState(false);
  const [rotated, setRotated] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const fromInputId = useId();

  // Derived: to-amount from live prices
  const parsedFrom = parseFloat(fromAmount);
  const fromUsd =
    fromToken && isFinite(parsedFrom) ? parsedFrom * fromToken.price : 0;
  const toAmount =
    fromToken && toToken && isFinite(parsedFrom) && parsedFrom > 0
      ? parsedFrom * (fromToken.price / toToken.price)
      : 0;
  const toUsd = toToken && toAmount > 0 ? toAmount * toToken.price : 0;

  const exchangeRate =
    fromToken && toToken
      ? `1 ${fromToken.currency} ≈ ${formatAmount(fromToken.price / toToken.price, 6)} ${toToken.currency}`
      : null;

  /* ── Validation ──────────────────────────────── */
  function validate(): string | null {
    if (!fromToken || !toToken) return "Please select both tokens.";
    if (fromToken.currency === toToken.currency)
      return "Please select two different tokens.";
    if (!fromAmount || isNaN(parsedFrom) || parsedFrom <= 0)
      return "Please enter a valid amount greater than 0.";
    return null;
  }

  /* ── Handlers ────────────────────────────────── */
  function handleFromChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    // Allow only numeric input (including decimals)
    if (val === "" || /^\d*\.?\d*$/.test(val)) {
      setFromAmount(val);
      setFieldError(null);
    }
  }

  const handleSwapTokens = useCallback(() => {
    setRotated((r) => !r);
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount > 0 ? formatAmount(toAmount) : "");
    setFieldError(null);
  }, [fromToken, toToken, toAmount]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setFieldError(err);
      return;
    }
    setFieldError(null);
    setSwapping(true);
    // Simulate backend call
    await new Promise((r) => setTimeout(r, 1800));
    setSwapping(false);
    setToast({
      type: "success",
      message: `Swapped ${parsedFrom} ${fromToken!.currency} → ${formatAmount(toAmount, 4)} ${toToken!.currency}`,
    });
    setFromAmount("");
  }

  /* ── Render ──────────────────────────────────── */
  if (loading) return <Skeleton />;

  if (fetchError) {
    return (
      <div className="swap-card swap-card--error">
        <p>⚠️ {fetchError}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <form className="swap-card" onSubmit={handleSubmit} noValidate>
        {/* Header */}
        <div className="swap-header">
          <h1 className="swap-title">Currency Swap</h1>
          <p className="swap-subtitle">
            Live quote based on latest available token prices.
          </p>
        </div>

        {/* From row */}
        <div className="swap-row">
          <div className="swap-row-top">
            <TokenSelector
              tokens={tokens}
              selected={fromToken}
              onChange={setFromToken}
              label="From"
            />
            <div className="amount-wrapper">
              <label htmlFor={fromInputId} className="sr-only">
                Amount to swap
              </label>
              <input
                id={fromInputId}
                className="amount-input"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={fromAmount}
                onChange={handleFromChange}
                autoComplete="off"
              />
            </div>
          </div>
          <div className="swap-row-bottom">
            <span />
            <span className="usd-value">
              {fromUsd > 0 ? formatUsd(fromUsd) : "—"}
            </span>
          </div>
        </div>

        {/* Swap arrow */}
        <div className="swap-divider">
          <button
            type="button"
            className={`swap-arrow-btn ${rotated ? "swap-arrow-btn--rotated" : ""}`}
            onClick={handleSwapTokens}
            aria-label="Swap tokens"
            title="Swap tokens"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 16V4m0 0L3 8m4-4l4 4" />
              <path d="M17 8v12m0 0l4-4m-4 4l-4-4" />
            </svg>
          </button>
        </div>

        {/* To row */}
        <div className="swap-row">
          <div className="swap-row-top">
            <TokenSelector
              tokens={tokens}
              selected={toToken}
              onChange={setToToken}
              label="To"
            />
            <div className="amount-wrapper">
              <input
                className="amount-input amount-input--readonly"
                type="text"
                readOnly
                placeholder="0"
                value={toAmount > 0 ? formatAmount(toAmount) : ""}
                tabIndex={-1}
              />
            </div>
          </div>
          <div className="swap-row-bottom">
            <span />
            <span className="usd-value">
              {toUsd > 0 ? formatUsd(toUsd) : "—"}
            </span>
          </div>
        </div>

        {/* Exchange rate */}
        {exchangeRate && (
          <div className="exchange-rate">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
            {exchangeRate}
          </div>
        )}

        {/* Field error */}
        {fieldError && (
          <div className="field-error" role="alert">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {fieldError}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          className={`swap-btn ${swapping ? "swap-btn--loading" : ""}`}
          disabled={swapping}
        >
          {swapping ? (
            <>
              <span className="swap-spinner" />
              Confirming Swap…
            </>
          ) : (
            "Confirm Swap"
          )}
        </button>
      </form>
    </>
  );
}
