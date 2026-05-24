# Problem 3: Messy React — Computational Inefficiencies & Anti-Patterns

Below is a full audit of every bug, anti-pattern, and inefficiency in the
original code, followed by a refactored version that fixes them all.

---

## Issues Found

### 1.Bug — `lhsPriority` is never declared (ReferenceError at runtime)

```tsx
// ORIGINAL – crashes at runtime
const balancePriority = getPriority(balance.blockchain);
if (lhsPriority > -99) {         // ← lhsPriority is undefined!
```

`balancePriority` is computed but then compared using the undeclared identifier
`lhsPriority`. This causes a `ReferenceError` every time the component renders
with at least one balance.

**Fix:** replace `lhsPriority` with `balancePriority`.

---

### 2.Bug — `WalletBalance` is missing the `blockchain` property

```tsx
interface WalletBalance {
  currency: string;
  amount: number;
  // blockchain is missing!
}
```

`getPriority(balance.blockchain)` is called throughout the component, but
`blockchain` does not exist on `WalletBalance`. TypeScript would raise a
compile-time error, and the value passed to `getPriority` would always be
`undefined`, returning the default priority of `-99`.

**Fix:** add `blockchain: string` to the interface.

---

### 3.Bug — Filter logic is inverted (shows zero/negative balances instead of positive ones)

```tsx
// ORIGINAL
if (lhsPriority > -99) {
  if (balance.amount <= 0) {   // ← keeps balances with NON-POSITIVE amounts
    return true;
  }
}
return false;
```

The intent of a "wallet balance" list is to display currencies the user
actually holds (amount > 0). The current logic does the opposite: it only
keeps balances whose amount is **≤ 0**.

**Fix:**
```tsx
return balancePriority > -99 && balance.amount > 0;
```

---

### 4. ⚡ Inefficiency — `prices` is in the `useMemo` dependency array but is not used inside the callback

```tsx
const sortedBalances = useMemo(() => {
  return balances.filter(...).sort(...);
}, [balances, prices]);   // ← prices is listed but never referenced inside
```

This causes `sortedBalances` to be recomputed every time `prices` changes,
even though prices have no effect on filtering or sorting.

**Fix:** remove `prices` from the dependency array.

---

### 5.Bug — `formattedBalances` is computed but `rows` maps over `sortedBalances` instead

```tsx
const formattedBalances = sortedBalances.map((balance: WalletBalance) => ({
  ...balance,
  formatted: balance.amount.toFixed()
}));

// Then, rows maps sortedBalances (not formattedBalances):
const rows = sortedBalances.map((balance: FormattedWalletBalance, index) => {
  ...
  formattedAmount={balance.formatted}  // ← balance.formatted is undefined!
```

`formattedBalances` is never used. `rows` iterates over `sortedBalances` and
casts it to `FormattedWalletBalance`, but the `formatted` field doesn't exist
on those objects, so `formattedAmount` is always `undefined`.

**Fix:** map `rows` over `formattedBalances` (or merge the two maps into one).

---

### 6.Anti-pattern — Array `index` used as React `key`

```tsx
const rows = sortedBalances.map((balance, index) => (
  <WalletRow key={index} ... />
));
```

Using the array index as a key causes incorrect reconciliation when the list
is reordered (e.g., after sorting by priority). React may reuse the wrong DOM
nodes, leading to stale UI or missing animations.

**Fix:** use a stable, unique identifier — `balance.currency` is a natural choice.

---

### 7. ⚡ Inefficiency — `getPriority` is redefined on every render

```tsx
const WalletPage: React.FC<Props> = (props) => {
  ...
  const getPriority = (blockchain: any): number => { ... }; // recreated each render
```

The function has no dependencies on props or state, so recreating it on every
render wastes memory and prevents referential equality checks from being useful.

**Fix:** move `getPriority` outside the component (or to a utility module).

---

### 8.Anti-pattern — `getPriority` parameter typed as `any`

```tsx
const getPriority = (blockchain: any): number => { ... }
```

Using `any` disables TypeScript's type-checking for that argument, defeating
the purpose of using TypeScript.

**Fix:** type the parameter as `string`.

---

### 9. ⚡ Inefficiency — Sort comparator missing `return 0` for equal priorities

```tsx
.sort((lhs, rhs) => {
  if (leftPriority > rightPriority) return -1;
  else if (rightPriority > leftPriority) return 1;
  // no return for equal case → undefined → treated as 0 but not explicit
})
```

While JavaScript engines generally handle this, an explicit `return 0` makes
the intent clear and is required for TypeScript's strict mode comparator type.

**Fix:** add `return 0` at the end of the comparator.

---

### 10.Anti-pattern — `children` is destructured but never rendered

```tsx
const { children, ...rest } = props;
// ...
return <div {...rest}>{rows}</div>   // ← children is silently dropped
```

Destructuring `children` from props and then not rendering it means any child
elements passed by the parent are silently ignored, which is unexpected
behaviour.

**Fix:** either render `{children}` in the JSX, or remove it from the
destructuring if it is intentionally not supported.

---

## Summary Table

| # | Severity | Category | Description |
|---|----------|----------|-------------|
| 1 | Bug | Runtime | `lhsPriority` undeclared — ReferenceError |
| 2 | Bug | TypeScript | `blockchain` missing from `WalletBalance` interface |
| 3 | Bug | Logic | Filter keeps ≤ 0 balances instead of > 0 |
| 4 | Perf | React | `prices` in `useMemo` deps but unused inside |
| 5 | Bug | Logic | `formattedBalances` unused; `rows` reads undefined `.formatted` |
| 6 | Warn | React | Array index used as `key` |
| 7 | Perf | React | `getPriority` recreated on every render |
| 8 | Warn | TypeScript | `any` type on `getPriority` parameter |
| 9 | Minor | Logic | Missing `return 0` in sort comparator |
| 10 | Warn | React | `children` destructured but never rendered |
