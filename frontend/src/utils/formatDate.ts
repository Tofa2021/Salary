const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

export function formatDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    const match = ISO_DATE_RE.exec(iso);
    if (!match) return iso;
    const [, year, month, day] = match;
    return `${day}.${month}.${year}`;
}

export function formatDateRange(
    r: { from: string | null | undefined; to: string | null | undefined } | null | undefined
): string {
    if (!r || !r.from) return '—';
    return r.to
        ? `${formatDate(r.from)} — ${formatDate(r.to)}`
        : `${formatDate(r.from)} — бессрочно`;
}

export function formatPeriod(
    from: string | null | undefined,
    to: string | null | undefined
): string {
    if (!from && !to) return '—';
    if (!to) return `${formatDate(from)} — бессрочно`;
    return `${formatDate(from)} — ${formatDate(to)}`;
}
