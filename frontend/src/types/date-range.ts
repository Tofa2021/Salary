export interface DateRange {
    from: string;
    to: string | null;
}

export function dateRange(from: string, to: string): DateRange {
    if (to < from) {
        throw new Error('to >= from');
    }
    return { from, to };
}
