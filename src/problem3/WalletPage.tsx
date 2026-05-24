/**
 * Problem 3: Messy React — Refactored Solution
 *
 * All 10 issues from README.md are addressed below.
 * Each fix is annotated with the issue number it resolves.
 */

import React, { useMemo } from "react";
import type { BoxProps } from "./types"; // adjust import to your project

/* ─────────────────────────────────────────────────────────────
   Interfaces
   Fix #2: added `blockchain` field to WalletBalance
   ───────────────────────────────────────────────────────────── */

interface WalletBalance {
  currency: string;
  amount: number;
  blockchain: string; // Fix #2 – was missing
}

interface FormattedWalletBalance extends WalletBalance {
  formatted: string;
}

interface Props extends BoxProps {}

/* ─────────────────────────────────────────────────────────────
   Pure helper — outside the component
   Fix #7: no longer recreated on every render
   Fix #8: parameter typed as `string`, not `any`
   ───────────────────────────────────────────────────────────── */

const BLOCKCHAIN_PRIORITY: Record<string, number> = {
  Osmosis: 100,
  Ethereum: 50,
  Arbitrum: 30,
  Zilliqa: 20,
  Neo: 20,
};

function getPriority(blockchain: string): number {
  return BLOCKCHAIN_PRIORITY[blockchain] ?? -99;
}

/* ─────────────────────────────────────────────────────────────
   Component
   ───────────────────────────────────────────────────────────── */

const WalletPage: React.FC<Props> = (props: Props) => {
  const { children, ...rest } = props;
  const balances = useWalletBalances();
  const prices = usePrices();

  /* Fix #4: removed `prices` from deps — it is not used inside the memo
     Fix #1: replaced `lhsPriority` with `balancePriority`
     Fix #3: filter now keeps balances with amount > 0
     Fix #9: sort comparator returns 0 for equal priorities              */
  const sortedBalances = useMemo<WalletBalance[]>(() => {
    return balances
      .filter((balance: WalletBalance) => {
        const balancePriority = getPriority(balance.blockchain); // Fix #1
        return balancePriority > -99 && balance.amount > 0;      // Fix #3
      })
      .sort((lhs: WalletBalance, rhs: WalletBalance) => {
        const leftPriority = getPriority(lhs.blockchain);
        const rightPriority = getPriority(rhs.blockchain);
        if (leftPriority > rightPriority) return -1;
        if (rightPriority > leftPriority) return 1;
        return 0; // Fix #9
      });
  }, [balances]); // Fix #4 – prices removed

  /* Fix #5: formattedBalances is now actually used when building rows */
  const formattedBalances = useMemo<FormattedWalletBalance[]>(
    () =>
      sortedBalances.map((balance) => ({
        ...balance,
        formatted: balance.amount.toFixed(2),
      })),
    [sortedBalances]
  );

  /* Fix #5: rows now maps formattedBalances (not sortedBalances)
     Fix #6: currency used as key instead of index                */
  const rows = formattedBalances.map((balance: FormattedWalletBalance) => {
    const usdValue = prices[balance.currency] * balance.amount;
    return (
      <WalletRow
        className={classes.row}
        key={balance.currency}          // Fix #6 – stable key
        amount={balance.amount}
        usdValue={usdValue}
        formattedAmount={balance.formatted}
      />
    );
  });

  return (
    <div {...rest}>
      {rows}
      {children} {/* Fix #10 – children are now rendered */}
    </div>
  );
};

export default WalletPage;
