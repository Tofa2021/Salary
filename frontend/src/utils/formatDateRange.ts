import { DateRange } from '../types/date-range';

export function formatDateRange(r: DateRange | null | undefined): string {
    if (!r || !r.from) return '—';
    return r.to ? `${r.from} — ${r.to}` : `${r.from} — бессрочно`;
}
