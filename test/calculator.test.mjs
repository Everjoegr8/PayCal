import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveObservedRate, estimatePayment, roundUpToIncrement } from '../src/calculator.mjs';

test('rounds funding upwards without adding a whole extra denomination when unnecessary', () => {
  assert.equal(roundUpToIncrement(29290, 10), 29290);
  assert.equal(roundUpToIncrement(29290.01, 10), 29300);
  assert.equal(roundUpToIncrement(29301, 100), 29400);
});

test('calculates a basic USD subscription at the reference rate plus safety allowance', () => {
  const result = estimatePayment({ amount: 20, marketRate: 1450, reservePct: 1, roundingIncrement: 10 });
  assert.equal(result.expectedDebit, 29000);
  assert.equal(result.reserve, 290);
  assert.equal(result.rawFundingTarget, 29290);
  assert.equal(result.recommendedFunding, 29290);
  assert.equal(result.roundingExcess, 0);
});

test('calculates taxes, foreign fees, FX markup, local fees and fee tax transparently', () => {
  const result = estimatePayment({
    amount: 20, marketRate: 1450, fxMarkupPct: 2,
    serviceTaxPct: 7.5, foreignPercentFeePct: 1, foreignFixedFee: 0.3,
    localPercentFeePct: 1.5, localFixedFeeNgn: 100, localFeeTaxPct: 7.5,
    reservePct: 1.5, roundingIncrement: 10
  });
  assert.equal(result.effectiveRate, 1479);
  assert.equal(result.serviceTax, 1.5);
  assert.equal(result.foreignFees, 0.5);
  assert.equal(result.foreignSubtotal, 22);
  assert.equal(result.convertedAmount, 32538);
  assert.equal(result.localFees, 588.07);
  assert.equal(result.localFeeTax, 44.11);
  assert.equal(result.expectedDebit, 33170.18);
  assert.equal(result.recommendedFunding, 33670);
  assert.ok(result.recommendedFunding >= result.rawFundingTarget);
});

test('a manually supplied all-in FX rate replaces the market spread model', () => {
  const result = estimatePayment({ amount: 20, marketRate: 1450, customFxRate: 1520, fxMarkupPct: 9, reservePct: 1, roundingIncrement: 10 });
  assert.equal(result.effectiveRate, 1520);
  assert.equal(result.expectedDebit, 30400);
  assert.equal(result.recommendedFunding, 30710);
});

test('calibrated all-in rate can calculate even when reference feed is unavailable', () => {
  const result = estimatePayment({ amount: 20, marketRate: 0, allInObservedRate: 1500, reservePct: 0, roundingIncrement: 1 });
  assert.equal(result.expectedDebit, 30000);
  assert.equal(result.recommendedFunding, 30000);
});

test('derives observed all-in FX rate from a settled card statement', () => {
  assert.equal(deriveObservedRate(31650, 21), 1507.142857);
});

test('rejects zero amounts, negative fees and invalid rounding increments', () => {
  assert.throws(() => estimatePayment({ amount: 0, marketRate: 1500 }), /amount must be greater than zero/);
  assert.throws(() => estimatePayment({ amount: 20, marketRate: 1500, fxMarkupPct: -1 }), /fxMarkupPct/);
  assert.throws(() => roundUpToIncrement(200, 0), /greater than zero/);
  assert.throws(() => deriveObservedRate(0, 20), /greater than zero/);
});
