export interface Money {
    amount: number;
    currency?: string | null;
}

export function formatMoney(
    money: Money | number | null | undefined,
    fallbackCurrency = 'BYN'
): string {
    if (money === null || money === undefined) {
        return '—';
    }

    const amount = typeof money === 'number' ? money : Number(money.amount ?? 0);
    const currency =
        (typeof money === 'object' && money.currency ? money.currency.trim() : '') ||
        fallbackCurrency;

    try {
        return new Intl.NumberFormat('ru-BY', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${amount.toFixed(2)} ${currency}`;
    }
}
