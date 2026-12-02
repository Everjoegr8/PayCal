/**
 * Transparent payment estimation. All fee assumptions are supplied by the user;
 * this module never embeds claimed fee schedules for third-party services.
 */

const finiteNonNegative = (value, name) => {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number.`);
  }
  return number;
};

const roundMoney = (value, decimals = 2) => Number(Number(value).toFixed(decimals));

/** Round a funding target upward to a user-selected denomination. */
export function roundUpToIncrement(amount, increment = 10) {
  const value = finiteNonNegative(amount, 'amount');
  const step = finiteNonNegative(increment, 'increment');
  if (step <= 0) throw new RangeError('increment must be greater than zero.');
  return Math.ceil((value - Number.EPSILON) / step) * step;
}

/**
 * Estimate the NGN debit for an international service purchase.
 *
 * Inputs:
 * - amount: merchant price in foreign currency
 * - marketRate: reference NGN per one unit of foreign currency
 * - fxMarkupPct: additional FX spread over the reference rate
 * - customFxRate: when positive, replaces reference rate + markup
 * - serviceTaxPct: merchant/platform tax applied to the subscription amount
 * - foreignPercentFeePct / foreignFixedFee: foreign-currency charges
 * - localPercentFeePct / localFixedFeeNgn: NGN card/processor charges
 * - localFeeTaxPct: tax on local card/processor fees
 * - reservePct: optional safety reserve, not an assumed provider fee
 * - roundingIncrement: amount to round the funding recommendation upward to
 *
 * An allInObservedRate represents a rate calibrated from a previous statement.
 * When supplied, it intentionally replaces all other fee assumptions because
 * it already incorporates the previous transaction's observed cost.
 */
export function estimatePayment(input) {
  const amount = finiteNonNegative(input.amount, 'amount');
  const marketRate = finiteNonNegative(input.marketRate ?? 0, 'marketRate');
  if (amount <= 0) throw new RangeError('amount must be greater than zero.');

  const allInObservedRate = finiteNonNegative(input.allInObservedRate, 'allInObservedRate');
  const customFxRate = finiteNonNegative(input.customFxRate ?? 0, 'customFxRate');
  if (marketRate <= 0 && allInObservedRate <= 0 && customFxRate <= 0) throw new RangeError('A positive reference, custom, or observed FX rate is required.');
  const roundingIncrement = input.roundingIncrement ?? 10;
  const reservePct = finiteNonNegative(input.reservePct ?? 1, 'reservePct');

  if (allInObservedRate > 0) {
    const expectedDebit = roundMoney(amount * allInObservedRate);
    const reserve = roundMoney(expectedDebit * reservePct / 100);
    const rawFundingTarget = expectedDebit + reserve;
    const recommendedFunding = roundUpToIncrement(rawFundingTarget, roundingIncrement);
    return {
      mode: 'observed-all-in',
      amount,
      marketRate,
      effectiveRate: allInObservedRate,
      foreignSubtotal: amount,
      serviceTax: 0,
      foreignFees: 0,
      convertedAmount: expectedDebit,
      localFees: 0,
      localFeeTax: 0,
      expectedDebit,
      reserve,
      reservePct,
      rawFundingTarget: roundMoney(rawFundingTarget),
      recommendedFunding,
      roundingExcess: roundMoney(recommendedFunding - rawFundingTarget),
      marketOnlyCost: marketRate > 0 ? roundMoney(amount * marketRate) : null,
      note: 'Observed all-in rate replaces separate fee assumptions. Best suited to repeat payments with a similar amount and checkout route.'
    };
  }

  const fxMarkupPct = finiteNonNegative(input.fxMarkupPct ?? 0, 'fxMarkupPct');
  const serviceTaxPct = finiteNonNegative(input.serviceTaxPct ?? 0, 'serviceTaxPct');
  const foreignPercentFeePct = finiteNonNegative(input.foreignPercentFeePct ?? 0, 'foreignPercentFeePct');
  const foreignFixedFee = finiteNonNegative(input.foreignFixedFee ?? 0, 'foreignFixedFee');
  const localPercentFeePct = finiteNonNegative(input.localPercentFeePct ?? 0, 'localPercentFeePct');
  const localFixedFeeNgn = finiteNonNegative(input.localFixedFeeNgn ?? 0, 'localFixedFeeNgn');
  const localFeeTaxPct = finiteNonNegative(input.localFeeTaxPct ?? 0, 'localFeeTaxPct');

  const serviceTax = amount * serviceTaxPct / 100;
  const foreignPercentFee = amount * foreignPercentFeePct / 100;
  const foreignFees = foreignPercentFee + foreignFixedFee;
  const foreignTotal = amount + serviceTax + foreignFees;
  const effectiveRate = customFxRate > 0 ? customFxRate : marketRate * (1 + fxMarkupPct / 100);
  const convertedAmount = foreignTotal * effectiveRate;
  const localPercentFee = convertedAmount * localPercentFeePct / 100;
  const localFees = localPercentFee + localFixedFeeNgn;
  const localFeeTax = localFees * localFeeTaxPct / 100;
  const expectedDebit = roundMoney(convertedAmount + localFees + localFeeTax);
  const reserve = roundMoney(expectedDebit * reservePct / 100);
  const rawFundingTarget = expectedDebit + reserve;
  const recommendedFunding = roundUpToIncrement(rawFundingTarget, roundingIncrement);
  const marketOnlyCost = roundMoney(amount * marketRate);

  return {
    mode: customFxRate > 0 ? 'custom-rate' : 'reference-plus-markup',
    amount,
    marketRate,
    effectiveRate: roundMoney(effectiveRate, 6),
    foreignSubtotal: roundMoney(foreignTotal, 4),
    serviceTax: roundMoney(serviceTax, 4),
    foreignFees: roundMoney(foreignFees, 4),
    convertedAmount: roundMoney(convertedAmount),
    localFees: roundMoney(localFees),
    localFeeTax: roundMoney(localFeeTax),
    expectedDebit,
    reserve,
    reservePct,
    rawFundingTarget: roundMoney(rawFundingTarget),
    recommendedFunding,
    roundingExcess: roundMoney(recommendedFunding - rawFundingTarget),
    marketOnlyCost,
    note: customFxRate > 0
      ? 'Using your manually entered all-in FX rate. The FX markup field is ignored.'
      : 'Using the market reference rate plus your configured FX markup.'
  };
}

/** Calculate an all-in observed FX rate from a statement/receipt. */
export function deriveObservedRate(actualNgnDebit, foreignAmountCharged) {
  const debit = finiteNonNegative(actualNgnDebit, 'actualNgnDebit');
  const foreign = finiteNonNegative(foreignAmountCharged, 'foreignAmountCharged');
  if (debit <= 0 || foreign <= 0) {
    throw new RangeError('Both the actual NGN debit and foreign amount must be greater than zero.');
  }
  return roundMoney(debit / foreign, 6);
}
