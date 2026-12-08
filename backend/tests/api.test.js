/**
 * DigitLedger Backend API & Business Calculations Verification Suite
 */
import assert from 'node:assert';
import { calculateRecordPnL, formatINR } from '../src/utils/calculations.js';
import app from '../src/app.js';
import http from 'node:http';

console.log('🧪 Starting DigitLedger Backend Verification Tests...\n');

// 1. Test Calculation Engine: Standard Winning Digit
{
  const digitTotals = {
    0: 100,
    1: 200,
    2: 300,
    3: 0,
    4: 50,
    5: 100,
    6: 150,
    7: 50,
    8: 50,
    9: 0,
  };
  // Total sum = 100+200+300+0+50+100+150+50+50+0 = 1000
  // Selected winning result digit: 2 (amount = 300)
  // Lose = 300 * 10 = 3000
  // Hisab = 1000 - 3000 = -2000 (negative / red)
  const pnl = calculateRecordPnL(digitTotals, 2);

  assert.strictEqual(pnl.grandTotal, 1000, 'Grand total must equal 1000');
  assert.strictEqual(pnl.winningDigitTotal, 300, 'Winning digit total must be 300');
  assert.strictEqual(pnl.lose, 3000, 'Lose must be winningDigitTotal * 10 = 3000');
  assert.strictEqual(pnl.hisab, -2000, 'Hisab must be 1000 - 3000 = -2000');
  assert.strictEqual(pnl.profit, -2000, 'Profit must match hisab');
  console.log('  ✅ Calculation Test 1 Passed: Negative Hisab (Lose > Grand Total)');
}

// 2. Test Calculation Engine: Profitable Round (Positive Hisab)
{
  const digitTotals = {
    0: 500,
    1: 500,
    2: 500,
    3: 500,
    4: 500,
    5: 500,
    6: 500,
    7: 500,
    8: 500,
    9: 50,
  };
  // Grand total = 9 * 500 + 50 = 4550
  // Winning digit: 9 (amount = 50)
  // Lose = 50 * 10 = 500
  // Hisab = 4550 - 500 = +4050 (positive / green)
  const pnl = calculateRecordPnL(digitTotals, 9);

  assert.strictEqual(pnl.grandTotal, 4550);
  assert.strictEqual(pnl.lose, 500);
  assert.strictEqual(pnl.hisab, 4050);
  console.log('  ✅ Calculation Test 2 Passed: Positive Hisab (Grand Total > Lose)');
}

// 3. Test Calculation Engine: Zero Hisab (Break-Even)
{
  const digitTotals = { 0: 1000 };
  // Grand Total = 1000
  // Winning digit: 0 (amount = 100) -> Wait, if winning digit amount is 100, lose = 1000, hisab = 0
  const digitTotals2 = { 0: 100, 1: 900 };
  const pnl = calculateRecordPnL(digitTotals2, 0);

  assert.strictEqual(pnl.grandTotal, 1000);
  assert.strictEqual(pnl.lose, 1000);
  assert.strictEqual(pnl.hisab, 0);
  console.log('  ✅ Calculation Test 3 Passed: Zero Hisab (Break Even)');
}

// 4. Test Currency Formatter
{
  assert.strictEqual(formatINR(0), '₹0');
  assert.strictEqual(formatINR(5000), '₹5,000');
  assert.strictEqual(formatINR(-2500), '-₹2,500');
  console.log('  ✅ Currency Formatter Test Passed');
}

// 5. Test Express Health Endpoint over HTTP
{
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;

  const res = await fetch(`http://127.0.0.1:${port}/api/health`);
  const body = await res.json();

  assert.strictEqual(res.status, 200);
  assert.strictEqual(body.status, 'ok');
  assert.strictEqual(body.database.type, 'MongoDB');
  assert.ok(body.database.targetUri.includes('mongodb://'));

  await new Promise((resolve) => server.close(resolve));
  console.log('  ✅ HTTP Server Health Endpoint Test Passed: /api/health returned 200 OK');
}

console.log('\n🎉 All backend test suites passed cleanly!\n');
