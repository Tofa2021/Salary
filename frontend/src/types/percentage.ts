export interface Percentage {
    value: number;
}

export function percentage(value: number): Percentage {
    if (value < 0 || value > 100) {
        throw new Error('percentage value must be 0..100');
    }
    return { value };
}
