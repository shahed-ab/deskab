import assert from "node:assert";

async function runDashboardTests() {
  console.log("Running Phase 7 Dashboard & Metrics Tests...");

  // 1. Answer satisfaction % formula per PRD
  // Answer satisfaction % = thumbs-up divided by rated answers.
  const calculateSatisfaction = (up: number, down: number): number => {
    const totalRated = up + down;
    return totalRated > 0 ? Math.round((up / totalRated) * 1000) / 10 : 100;
  };

  assert.strictEqual(calculateSatisfaction(98, 2), 98.0, "98 up out of 100 should be 98.0%");
  assert.strictEqual(calculateSatisfaction(0, 0), 100, "Unrated answers fallback to 100%");
  assert.strictEqual(calculateSatisfaction(4, 1), 80.0, "4 up out of 5 should be 80.0%");
  console.log("✓ Answer satisfaction % formula passed");

  // 2. Cited accuracy % formula per PRD
  // Cited answers % = answers containing at least one citation divided by all answers.
  const calculateCitedPct = (citedCount: number, allAnswers: number): number => {
    return allAnswers > 0 ? Math.round((citedCount / allAnswers) * 1000) / 10 : 0;
  };

  assert.strictEqual(calculateCitedPct(713, 720), 99.0, "713 cited out of 720 should be 99.0%");
  assert.strictEqual(calculateCitedPct(0, 10), 0.0, "0 cited out of 10 should be 0.0%");
  assert.strictEqual(calculateCitedPct(0, 0), 0, "0 answers should return 0%");
  console.log("✓ Cited answers % formula passed");

  // 3. Question trend vs previous 7 days formula
  const calculateTrendPct = (last7d: number, prev7d: number): number => {
    if (prev7d > 0) {
      return Math.round(((last7d - prev7d) / prev7d) * 1000) / 10;
    }
    return last7d > 0 ? 100 : 0;
  };

  assert.strictEqual(calculateTrendPct(1182, 1000), 18.2, "1182 vs 1000 should be +18.2%");
  assert.strictEqual(calculateTrendPct(800, 1000), -20.0, "800 vs 1000 should be -20.0%");
  assert.strictEqual(calculateTrendPct(15, 0), 100, "15 vs 0 should be 100%");
  assert.strictEqual(calculateTrendPct(0, 0), 0, "0 vs 0 should be 0%");
  console.log("✓ Question volume trend formula passed");

  // 4. Latency calculation test
  const latencies = [1100, 1300, 1200];
  const avgLatencySec = (
    latencies.reduce((acc, l) => acc + l, 0) /
    latencies.length /
    1000
  ).toFixed(1);
  assert.strictEqual(avgLatencySec, "1.2", "Average of 1100, 1300, 1200ms should be 1.2s");
  console.log("✓ Average latency calculation passed");

  console.log("\nAll Phase 7 Dashboard & Metrics tests passed successfully! 🎉");
}

runDashboardTests().catch((err) => {
  console.error("Dashboard tests failed:", err);
  process.exit(1);
});
