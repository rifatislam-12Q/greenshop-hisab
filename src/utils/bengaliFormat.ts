const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

// South Asian / Bangladeshi comma grouping: 1680000 -> ১৬,৮০,০০০
export function formatBnNumber(num: number): string {
  const rounded = Math.round(num);
  const sign = rounded < 0 ? '-' : '';
  const s = Math.abs(rounded).toString();
  if (s.length <= 3) return sign + toBnDigits(s);
  const lastThree = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return sign + toBnDigits(`${grouped},${lastThree}`);
}

export function formatBnMtCompact(mt: number): string {
  if (mt >= 100000) {
    const lakh = (mt / 100000).toFixed(2);
    return `${toBnDigits(lakh)} লাখ মে.টন`;
  }
  return `${formatBnNumber(mt)} মে.টন`;
}

export function formatBnCroreBdt(crore: number): string {
  if (crore >= 1000) {
    return `${formatBnNumber(Math.round(crore))} কোটি টাকা`;
  }
  return `${toBnDigits(crore.toFixed(0))} কোটি টাকা`;
}

export function formatBnPercent(pct: number): string {
  const text = Number.isInteger(pct) ? pct.toString() : pct.toFixed(1);
  return `${toBnDigits(text)}%`;
}
