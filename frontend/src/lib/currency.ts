export function formatUSD(cents: number | null | undefined): string {
  if (cents == null) return '$0.00';
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}$${dollars.toLocaleString('en-US')}.${rem.toString().padStart(2, '0')}`;
}

export function expectedRevenue(valueCents: number, probability: number): number {
  return Math.round((valueCents * probability) / 100);
}
