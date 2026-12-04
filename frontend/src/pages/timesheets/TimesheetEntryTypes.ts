import { TimeSheetEntryType } from '../../api/timesheets';

export interface EntryTypeMeta {
    value: TimeSheetEntryType;
    code: string;
    label: string;
    absence: boolean;
}

export const ENTRY_TYPES: readonly EntryTypeMeta[] = [
    { value: 'WORK', code: 'Я', label: 'Явка (рабочий день)', absence: false },
    { value: 'VACATION', code: 'ОТ', label: 'Ежегодный отпуск', absence: true },
    { value: 'SICK', code: 'Б', label: 'Больничный', absence: true },
    { value: 'DAY_OFF', code: 'В', label: 'Выходной', absence: true },
];

export const ENTRY_TYPE_BY_VALUE: Record<TimeSheetEntryType, EntryTypeMeta> = ENTRY_TYPES.reduce(
    (acc, t) => {
        acc[t.value] = t;
        return acc;
    },
    {} as Record<TimeSheetEntryType, EntryTypeMeta>
);

export const ENTRY_TYPE_OPTIONS = ENTRY_TYPES.map((t) => ({ value: t.value, label: t.label }));

export const ABSENCE_TYPES: ReadonlySet<TimeSheetEntryType> = new Set(
    ENTRY_TYPES.filter((t) => t.absence).map((t) => t.value)
);

export function isAbsence(type: TimeSheetEntryType | null | undefined): boolean {
    return type != null && ABSENCE_TYPES.has(type);
}

export function entryCode(type: TimeSheetEntryType | null | undefined): string {
    return type ? (ENTRY_TYPE_BY_VALUE[type]?.code ?? '—') : '—';
}

export function entryLabel(type: TimeSheetEntryType | null | undefined): string {
    return type ? (ENTRY_TYPE_BY_VALUE[type]?.label ?? type) : 'Не заполнено';
}
