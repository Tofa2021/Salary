export interface Period {
    year: number;
    month: number;
}

export function period(year: number, month: number): Period {
    if (month < 1 || month > 12) throw new Error('month must be 1..12');
    if (year < 1900 || year > 9999) throw new Error('year out of range');
    return { year, month };
}
