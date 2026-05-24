import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
} from "react";
import type { Token } from "../types";
import "./TokenSelector.css";

interface Props {
  tokens: Token[];
  selected: Token | null;
  onChange: (token: Token) => void;
  label: string;
  disabled?: boolean;
}

function TokenIcon({
  token,
  size = 24,
}: {
  token: Token;
  size?: number;
}) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <span
        className="token-icon-fallback"
        style={{ width: size, height: size, fontSize: size * 0.45 }}
      >
        {token.currency.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={token.iconUrl}
      alt={token.currency}
      width={size}
      height={size}
      className="token-icon-img"
      onError={() => setErrored(true)}
    />
  );
}

export default function TokenSelector({
  tokens,
  selected,
  onChange,
  label,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = tokens.filter((t) =>
    t.currency.toLowerCase().includes(search.toLowerCase())
  );

  const close = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) close();
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, close]);

  // Focus search when dropdown opens
  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  function handleSelect(token: Token) {
    onChange(token);
    close();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") close();
  }

  function handleTriggerKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((v) => !v);
    }
  }

  return (
    <div
      className="ts-container"
      ref={containerRef}
      onKeyDown={handleKeyDown}
    >
      <span className="ts-label">{label}</span>

      <button
        type="button"
        className={`ts-trigger ${open ? "ts-trigger--open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={handleTriggerKey}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <>
            <TokenIcon token={selected} size={22} />
            <span className="ts-trigger-name">{selected.currency}</span>
          </>
        ) : (
          <span className="ts-trigger-placeholder">Select token</span>
        )}
        <svg
          className={`ts-caret ${open ? "ts-caret--up" : ""}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="ts-dropdown" role="dialog" aria-label="Select token">
          <div className="ts-search-wrapper">
            <svg
              className="ts-search-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={searchRef}
              className="ts-search"
              type="text"
              placeholder="Search token..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <ul
            ref={listRef}
            className="ts-list"
            role="listbox"
            aria-label="Tokens"
          >
            {filtered.length === 0 ? (
              <li className="ts-empty">No tokens found</li>
            ) : (
              filtered.map((token) => (
                <li
                  key={token.currency}
                  role="option"
                  aria-selected={selected?.currency === token.currency}
                  className={`ts-option ${
                    selected?.currency === token.currency
                      ? "ts-option--selected"
                      : ""
                  }`}
                  onClick={() => handleSelect(token)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSelect(token);
                  }}
                  tabIndex={0}
                >
                  <TokenIcon token={token} size={28} />
                  <div className="ts-option-info">
                    <span className="ts-option-name">{token.currency}</span>
                    <span className="ts-option-price">
                      ${token.price.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 6,
                      })}
                    </span>
                  </div>
                  {selected?.currency === token.currency && (
                    <svg
                      className="ts-option-check"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
