import { useMemo, useState } from 'react';
import { Button, Modal } from '../../components/ui';
import {
    SurchargeHoursMap,
    TimeSheetEntry,
    TimeSheetEntryCommand,
    TimeSheetEntryType,
    TimeSheetResult,
} from '../../api/timesheets';
import { ENTRY_TYPES, entryCode, entryLabel, isAbsence } from './TimesheetEntryTypes';
import { DayHoursValue, validateDayHours } from './dayHours';
import { TimesheetDayEditor } from './TimesheetDayEditor';
import styles from './TimesheetGridModal.module.css';
import { formatDate } from '../../utils/formatDate';

const COLUMNS = 16;
const TOTAL_CELLS = COLUMNS * 2;
const DEFAULT_WORK_HOURS = '8';

const WEEKDAY_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTH_NAMES = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
];
const MONTH_NAMES_GEN = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
];

export interface TimesheetGridChanges {
    add: TimeSheetEntryCommand[];
    update: { entryId: number; command: TimeSheetEntryCommand }[];
    remove: number[];
}

interface CellState {
    type: TimeSheetEntryType | null;
    hours: string;
    overtime: string;
    night: string;
    holiday: string;
}

interface Props {
    open: boolean;
    timesheet: TimeSheetResult | null;
    loading: boolean;
    onClose: () => void;
    onSave: (changes: TimesheetGridChanges) => void;
}

function dateKey(year: number, month: number, day: number): string {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toNum(value: string): number {
    if (!value || value.trim() === '') return 0;
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
}

function fmt(value: string): string {
    return String(toNum(value));
}

function emptyCell(): CellState {
    return { type: null, hours: '', overtime: '', night: '', holiday: '' };
}

function readOvertime(map: SurchargeHoursMap | undefined): number {
    if (!map) return 0;
    return (
        Number(map.OVERTIME ?? 0) +
        Number(map.OVERTIME_FIRST_TWO ?? 0) +
        Number(map.OVERTIME_SUBSEQUENT ?? 0)
    );
}

function buildInitialCells(entries: TimeSheetEntry[]): Record<string, CellState> {
    const cells: Record<string, CellState> = {};
    for (const e of entries) {
        const absence = isAbsence(e.type);
        const overtime = readOvertime(e.surchargeHours);
        const night = Number(e.surchargeHours?.NIGHT ?? 0);
        const holiday = Number(e.surchargeHours?.HOLIDAY ?? 0);
        cells[e.date] = {
            type: e.type,
            hours: absence ? '' : String(e.totalWorkedHours),
            overtime: overtime > 0 ? String(overtime) : '',
            night: night > 0 ? String(night) : '',
            holiday: holiday > 0 ? String(holiday) : '',
        };
    }
    return cells;
}

function cellSurchargeMap(cell: CellState): SurchargeHoursMap {
    const map: SurchargeHoursMap = {};
    const overtime = toNum(cell.overtime);
    const night = toNum(cell.night);
    const holiday = toNum(cell.holiday);
    if (overtime > 0) map.OVERTIME = overtime;
    if (night > 0) map.NIGHT = night;
    if (holiday > 0) map.HOLIDAY = holiday;
    return map;
}

export function TimesheetGridModal({ open, timesheet, loading, onClose, onSave }: Props) {
    const periodStart = timesheet?.periodStart ?? '';
    const periodEnd = timesheet?.periodEnd ?? '';

    const [year, month] = periodStart.split('-').map(Number);
    const daysInMonth = year && month ? new Date(year, month, 0).getDate() : 0;

    const [cells, setCells] = useState<Record<string, CellState>>(() =>
        buildInitialCells(timesheet?.entries ?? [])
    );
    const [editor, setEditor] = useState<{ date: string; anchor: HTMLElement } | null>(null);

    const readOnly = timesheet?.status !== 'DRAFT';

    const originalByDate = useMemo(() => {
        const map = new Map<string, TimeSheetEntry>();
        for (const e of timesheet?.entries ?? []) map.set(e.date, e);
        return map;
    }, [timesheet]);

    const days = useMemo(
        () =>
            Array.from({ length: TOTAL_CELLS }, (_, i) => {
                const day = i + 1;
                if (!daysInMonth || day > daysInMonth) return null;
                const date = dateKey(year, month, day);
                const dow = new Date(year, month - 1, day).getDay();
                return {
                    day,
                    date,
                    dow,
                    weekend: dow === 0 || dow === 6,
                    inPeriod: date >= periodStart && date <= periodEnd,
                };
            }),
        [daysInMonth, year, month, periodStart, periodEnd]
    );

    function setCellType(date: string, type: TimeSheetEntryType | null) {
        setCells((prev) => {
            const current = prev[date] ?? emptyCell();
            if (type === null) return { ...prev, [date]: emptyCell() };
            if (isAbsence(type)) {
                return {
                    ...prev,
                    [date]: { type, hours: '', overtime: '', night: '', holiday: '' },
                };
            }
            const keep = current.hours && Number(current.hours) > 0;
            return {
                ...prev,
                [date]: { ...current, type, hours: keep ? current.hours : DEFAULT_WORK_HOURS },
            };
        });
    }

    function setCellHours(date: string, hours: string) {
        setCells((prev) => ({
            ...prev,
            [date]: { ...(prev[date] ?? emptyCell()), hours },
        }));
    }

    function applyEditor(date: string, value: DayHoursValue) {
        setCells((prev) => ({
            ...prev,
            [date]: {
                ...(prev[date] ?? emptyCell()),
                hours: value.hours,
                overtime: value.overtime,
                night: value.night,
                holiday: value.holiday,
            },
        }));
        setEditor(null);
    }

    function fillGaps() {
        setCells((prev) => {
            const next = { ...prev };
            for (const d of days) {
                if (!d || !d.inPeriod) continue;
                if (next[d.date]?.type) continue;
                next[d.date] = d.weekend
                    ? { type: 'DAY_OFF', hours: '', overtime: '', night: '', holiday: '' }
                    : {
                          type: 'WORK',
                          hours: DEFAULT_WORK_HOURS,
                          overtime: '',
                          night: '',
                          holiday: '',
                      };
            }
            return next;
        });
    }

    function clearAll() {
        setCells((prev) => {
            const next = { ...prev };
            for (const d of days) {
                if (!d || !d.inPeriod) continue;
                next[d.date] = emptyCell();
            }
            return next;
        });
    }

    const errors = useMemo(() => {
        const map: Record<string, string> = {};
        for (const d of days) {
            if (!d || !d.inPeriod) continue;
            const cell = cells[d.date];
            if (!cell?.type || isAbsence(cell.type)) continue;
            const problems = validateDayHours(cell);
            if (problems.length > 0) {
                map[d.date] = `День ${d.day}: ${problems.join('; ')}`;
            }
        }
        return map;
    }, [days, cells]);

    const summary = useMemo(() => {
        let workDays = 0;
        let totalHours = 0;
        let overtime = 0;
        let night = 0;
        let holiday = 0;
        const absence: Record<string, number> = {};
        for (const d of days) {
            if (!d || !d.inPeriod) continue;
            const cell = cells[d.date];
            if (!cell?.type) continue;
            if (isAbsence(cell.type)) {
                absence[cell.type] = (absence[cell.type] ?? 0) + 1;
            } else {
                workDays += 1;
                totalHours += toNum(cell.hours);
                overtime += toNum(cell.overtime);
                night += toNum(cell.night);
                holiday += toNum(cell.holiday);
            }
        }
        return { workDays, totalHours, overtime, night, holiday, absence };
    }, [days, cells]);

    const changes = useMemo<TimesheetGridChanges>(() => {
        const add: TimeSheetEntryCommand[] = [];
        const update: { entryId: number; command: TimeSheetEntryCommand }[] = [];
        const remove: number[] = [];

        for (const d of days) {
            if (!d || !d.inPeriod) continue;
            const cell = cells[d.date];
            const original = originalByDate.get(d.date);

            if (!cell?.type) {
                if (original) remove.push(original.id);
                continue;
            }

            const absence = isAbsence(cell.type);
            const hours = absence ? 0 : toNum(cell.hours);
            const surchargeHours: SurchargeHoursMap = absence ? {} : cellSurchargeMap(cell);

            const command: TimeSheetEntryCommand = {
                date: d.date,
                type: cell.type,
                totalWorkedHours: hours,
                surchargeHours,
            };

            if (!original) {
                add.push(command);
                continue;
            }

            const sameSurcharges =
                readOvertime(original.surchargeHours) === toNum(cell.overtime) &&
                Number(original.surchargeHours?.NIGHT ?? 0) === toNum(cell.night) &&
                Number(original.surchargeHours?.HOLIDAY ?? 0) === toNum(cell.holiday);

            if (
                original.type !== cell.type ||
                Number(original.totalWorkedHours) !== hours ||
                !sameSurcharges
            ) {
                update.push({ entryId: original.id, command });
            }
        }

        return { add, update, remove };
    }, [days, cells, originalByDate]);

    const changesCount = changes.add.length + changes.update.length + changes.remove.length;
    const hasErrors = Object.keys(errors).length > 0;
    const canSave = !readOnly && !loading && changesCount > 0 && !hasErrors;
    const errorList = Object.values(errors);

    const editorDay = editor ? days.find((d) => d && d.date === editor.date) : null;
    const editorCell = editor ? (cells[editor.date] ?? emptyCell()) : null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            title={timesheet ? `Табель за ${MONTH_NAMES[month - 1] ?? ''} ${year}` : 'Табель'}
            footer={
                <>
                    <span className={styles.footerInfo}>
                        {readOnly
                            ? 'Табель доступен только для просмотра'
                            : changesCount > 0
                              ? `Изменений: ${changesCount}`
                              : 'Нет изменений'}
                    </span>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Закрыть
                    </Button>
                    {!readOnly && (
                        <Button
                            variant="primary"
                            loading={loading}
                            disabled={!canSave}
                            onClick={() => onSave(changes)}
                        >
                            Сохранить
                        </Button>
                    )}
                </>
            }
        >
            <div className={styles.wrapper}>
                <div className={styles.toolbar}>
                    <div className={styles.legend}>
                        {ENTRY_TYPES.map((t) => (
                            <span key={t.value} className={styles.legendItem}>
                                <b className={styles.legendCode}>{t.code}</b>
                                {t.label}
                            </span>
                        ))}
                    </div>
                    {!readOnly && (
                        <div className={styles.tools}>
                            <button
                                type="button"
                                className={styles.toolBtn}
                                onClick={fillGaps}
                                disabled={loading}
                            >
                                Заполнить пропуски
                            </button>
                            <button
                                type="button"
                                className={styles.toolBtn}
                                onClick={clearAll}
                                disabled={loading}
                            >
                                Очистить
                            </button>
                        </div>
                    )}
                </div>

                <div className={styles.periodHint}>
                    Период табеля: {formatDate(periodStart)} — {formatDate(periodEnd)}.
                    {!readOnly && (
                        <>
                            {' '}
                            В клетке нижняя строка — доплаты <b>С/Н/П</b> (сверхурочные / ночные /
                            праздничные).
                        </>
                    )}
                </div>

                <div className={styles.gridScroll}>
                    <div className={styles.grid}>
                        {days.map((d, index) => {
                            if (!d) {
                                return (
                                    <div
                                        key={`void-${index}`}
                                        className={`${styles.cell} ${styles.cellVoid}`}
                                        aria-hidden="true"
                                    />
                                );
                            }

                            const cell = cells[d.date] ?? emptyCell();
                            const absence = isAbsence(cell.type);
                            const disabled = readOnly || !d.inPeriod || loading;
                            const invalid = Boolean(errors[d.date]);
                            const canOpenEditor = !disabled && cell.type === 'WORK';
                            const surText = absence
                                ? '—'
                                : `${fmt(cell.overtime)}/${fmt(cell.night)}/${fmt(cell.holiday)}`;
                            const hasSur =
                                toNum(cell.overtime) + toNum(cell.night) + toNum(cell.holiday) > 0;

                            const cellClasses = [
                                styles.cell,
                                d.weekend ? styles.weekend : '',
                                !d.inPeriod ? styles.outside : '',
                                invalid ? styles.invalid : '',
                            ]
                                .filter(Boolean)
                                .join(' ');

                            return (
                                <div key={d.date} className={cellClasses}>
                                    <button
                                        type="button"
                                        className={styles.dayHead}
                                        disabled={!canOpenEditor}
                                        title={
                                            canOpenEditor
                                                ? `Часы и доплаты за ${d.day} ${MONTH_NAMES_GEN[month - 1]}`
                                                : undefined
                                        }
                                        onClick={(e) =>
                                            setEditor({
                                                date: d.date,
                                                anchor: e.currentTarget,
                                            })
                                        }
                                    >
                                        <span className={styles.dayNum}>{d.day}</span>
                                        <span className={styles.dayDow}>
                                            {WEEKDAY_SHORT[d.dow]}
                                        </span>
                                    </button>

                                    <span className={styles.typeWrap}>
                                        <select
                                            className={styles.typeSelect}
                                            value={cell.type ?? ''}
                                            onChange={(e) =>
                                                setCellType(
                                                    d.date,
                                                    (e.target.value ||
                                                        null) as TimeSheetEntryType | null
                                                )
                                            }
                                            disabled={disabled}
                                            title={entryLabel(cell.type)}
                                            aria-label={`Тип дня ${d.day}`}
                                        >
                                            <option value="">Не заполнено</option>
                                            {ENTRY_TYPES.map((t) => (
                                                <option key={t.value} value={t.value}>
                                                    {t.label}
                                                </option>
                                            ))}
                                        </select>
                                        <span className={styles.typeCode} aria-hidden="true">
                                            {entryCode(cell.type)}
                                        </span>
                                    </span>

                                    <input
                                        className={styles.hoursInput}
                                        type="number"
                                        min="0"
                                        max="24"
                                        step="0.5"
                                        value={absence ? '' : cell.hours}
                                        placeholder={absence ? '—' : ''}
                                        onChange={(e) => setCellHours(d.date, e.target.value)}
                                        disabled={disabled || !cell.type || absence}
                                        aria-label={`Часы за ${d.day}`}
                                    />

                                    {canOpenEditor ? (
                                        <button
                                            type="button"
                                            className={`${styles.surLine} ${
                                                hasSur ? styles.surLineActive : ''
                                            }`}
                                            title={`Доплаты за ${d.day}: сверхурочные / ночные / праздничные`}
                                            aria-label={`Доплаты за ${d.day}`}
                                            onClick={(e) =>
                                                setEditor({
                                                    date: d.date,
                                                    anchor: e.currentTarget,
                                                })
                                            }
                                        >
                                            {surText}
                                        </button>
                                    ) : (
                                        <span className={styles.surLineStatic}>{surText}</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className={styles.summary}>
                    <span>
                        Рабочих дней: <b>{summary.workDays}</b>
                    </span>
                    <span>
                        Всего часов: <b>{summary.totalHours}</b>
                    </span>
                    <span>
                        Сверхурочные: <b>{summary.overtime}</b>
                    </span>
                    <span>
                        Ночные: <b>{summary.night}</b>
                    </span>
                    <span>
                        Праздничные: <b>{summary.holiday}</b>
                    </span>
                    {ENTRY_TYPES.filter((t) => t.absence).map((t) =>
                        summary.absence[t.value] ? (
                            <span key={t.value}>
                                {t.label}: <b>{summary.absence[t.value]}</b>
                            </span>
                        ) : null
                    )}
                </div>

                {hasErrors && (
                    <div className={styles.errors} role="alert">
                        {errorList.slice(0, 5).map((msg) => (
                            <div key={msg}>{msg}</div>
                        ))}
                        {errorList.length > 5 && <div>…и ещё {errorList.length - 5}</div>}
                    </div>
                )}
            </div>

            {editor && editorDay && editorCell && (
                <TimesheetDayEditor
                    anchor={editor.anchor}
                    dayLabel={`${editorDay.day} ${MONTH_NAMES_GEN[month - 1] ?? ''}`}
                    typeLabel={entryLabel(editorCell.type)}
                    value={{
                        hours: editorCell.hours,
                        overtime: editorCell.overtime,
                        night: editorCell.night,
                        holiday: editorCell.holiday,
                    }}
                    onApply={(value) => applyEditor(editor.date, value)}
                    onClose={() => setEditor(null)}
                />
            )}
        </Modal>
    );
}
