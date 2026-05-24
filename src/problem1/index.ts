/**
 * Problem 1: Three Ways to Sum to N
 *
 * Input:  n - any integer
 * Output: summation from 1 to n  (e.g. sum_to_n(5) === 15)
 *
 * Assumption: input always produces a result < Number.MAX_SAFE_INTEGER
 */

/**
 * Implementation A – Gauss closed-form formula
 * Time  complexity: O(1)
 * Space complexity: O(1)
 *
 * Uses the arithmetic-series identity:
 *   1 + 2 + … + n  =  n × (n + 1) / 2
 */
var sum_to_n_a = function (n: number): number {
  return (n * (n + 1)) / 2;
};

/**
 * Implementation B – Iterative loop
 * Time  complexity: O(n)
 * Space complexity: O(1)
 *
 * Accumulates the running total in a single loop pass.
 */
var sum_to_n_b = function (n: number): number {
  let total = 0;
  for (let i = 1; i <= n; i++) {
    total += i;
  }
  return total;
};

/**
 * Implementation C – Tail-recursive (functional style)
 * Time  complexity: O(n)
 * Space complexity: O(n) call-stack frames (O(1) with TCO)
 *
 * Expresses the summation as a recursive definition:
 *   sum(n) = n + sum(n - 1),  base case sum(0) = 0
 */
var sum_to_n_c = function (n: number): number {
  if (n <= 0) return 0;
  return n + sum_to_n_c(n - 1);
};

export { sum_to_n_a, sum_to_n_b, sum_to_n_c };
