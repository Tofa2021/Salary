export interface DayHoursValue {
    hours: string;
    overtime: string;
    night: string;
    holiday: string;
}

function num(value: string): number {
    if (value.trim() === '') return 0;
    return Number(value);
}

export function validateDayHours(value: DayHoursValue): string[] {
    const errors: string[] = [];
    const total = num(value.hours);

    if (value.hours.trim() === '' || Number.isNaN(total) || total <= 0 || total > 24) {
        errors.push('Всего часов: больше 0 и не более 24');
        return errors;
    }

    const items: [string, string][] = [
        ['Сверхурочные', value.overtime],
        ['Ночные', value.night],
        ['Праздничные', value.holiday],
    ];
    for (const [label, raw] of items) {
        const v = num(raw);
        if (Number.isNaN(v) || v < 0) {
            errors.push(`${label}: не меньше 0`);
        } else if (v > total) {
            errors.push(`${label}: не больше ${total} ч (входят в общее время)`);
        }
    }
    return errors;
}
