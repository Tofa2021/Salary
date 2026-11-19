export interface Money {
    amount: number;
    currency: string;
}

export function toMoneyAmount(value: number): number {
    if (!Number.isFinite(value)) throw new Error('amount must be finite');
    return Math.round(value * 100) / 100;
}

export function formatMoney(m: Money, locale = 'ru-RU'): string {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: m.currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(m.amount);
}
