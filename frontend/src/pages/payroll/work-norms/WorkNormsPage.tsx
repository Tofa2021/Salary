import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { UpsertWorkNormCommand, WorkNormResult, workNormsApi } from '../../../api/work-norms';
import styles from './WorkNormsPage.module.css';

const MONTHS = [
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

interface MonthNormRow {
    month: number;
    name: string;
    weekdays: number;
    suggestedHours: number;
    savedHours?: number;
}

function countWeekdaysInMonth(year: number, month: number): number {
    const daysInMonth = new Date(year, month, 0).getDate();
    let count = 0;
    for (let day = 1; day <= daysInMonth; day++) {
        const dow = new Date(year, month - 1, day).getDay();
        if (dow !== 0 && dow !== 6) count++;
    }
    return count;
}

export function WorkNormsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/work-norms');

    const now = new Date();
    const minYear = now.getFullYear() - 10;
    const maxYear = now.getFullYear() + 10;
    const [year, setYear] = useState(now.getFullYear());
    const [overrides, setOverrides] = useState<Record<number, string>>({});

    const {
        data: norms = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['work-norms', year],
        queryFn: () => workNormsApi.listByYear(year),
    });

    const savedMap = useMemo(() => {
        const map = new Map<number, number>();
        norms.forEach((n: WorkNormResult) => map.set(n.month, n.normHours));
        return map;
    }, [norms]);

    const rows: MonthNormRow[] = useMemo(() => {
        return MONTHS.map((name, idx) => {
            const month = idx + 1;
            const weekdays = countWeekdaysInMonth(year, month);
            return {
                month,
                name,
                weekdays,
                suggestedHours: weekdays * 8,
                savedHours: savedMap.get(month),
            };
        });
    }, [year, savedMap]);

    const getValue = (month: number): string => {
        if (Object.prototype.hasOwnProperty.call(overrides, month)) {
            return overrides[month];
        }
        const saved = savedMap.get(month);
        return saved !== undefined ? String(saved) : '';
    };

    const saveYearMutation = useMutation({
        mutationFn: (commands: UpsertWorkNormCommand[]) => workNormsApi.upsertYear(year, commands),
        onSuccess: () => {
            toast.show({ title: `Нормы за ${year} год сохранены`, variant: 'success' });
            setOverrides({});
            queryClient.invalidateQueries({ queryKey: ['work-norms', year] });
        },
        onError: () => toast.show({ title: 'Не удалось сохранить нормы', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (month: number) => workNormsApi.remove(year, month),
        onSuccess: (_, month) => {
            toast.show({ title: `Норма за ${MONTHS[month - 1]} удалена`, variant: 'success' });
            setOverrides((prev) => {
                const next = { ...prev };
                delete next[month];
                return next;
            });
            queryClient.invalidateQueries({ queryKey: ['work-norms', year] });
        },
        onError: () => toast.show({ title: 'Не удалось удалить норму', variant: 'error' }),
    });

    function handleYearChange(nextYear: number) {
        setYear(nextYear);
        setOverrides({});
    }

    function handleChange(month: number, value: string) {
        setOverrides((prev) => ({ ...prev, [month]: value }));
    }

    function handleFillByWeekdays(overwriteExisting: boolean) {
        setOverrides((prev) => {
            const next = { ...prev };
            for (let m = 1; m <= 12; m++) {
                const current = Object.prototype.hasOwnProperty.call(next, m)
                    ? next[m]
                    : savedMap.get(m) !== undefined
                      ? String(savedMap.get(m))
                      : '';
                if (overwriteExisting || !current.trim()) {
                    next[m] = String(countWeekdaysInMonth(year, m) * 8);
                }
            }
            return next;
        });
    }

    function getPendingCommands(): { commands: UpsertWorkNormCommand[]; errorMessage?: string } {
        const commands: UpsertWorkNormCommand[] = [];
        for (let m = 1; m <= 12; m++) {
            const raw = getValue(m).trim();
            if (!raw) continue;
            const num = Number(raw);
            if (Number.isNaN(num) || num <= 0 || num > 744) {
                return {
                    commands: [],
                    errorMessage: `Некорректное значение за ${MONTHS[m - 1]} (допустимо от 0.5 до 744)`,
                };
            }
            if (savedMap.get(m) !== num) {
                commands.push({ year, month: m, normHours: num });
            }
        }
        return { commands };
    }

    function handleSaveAll() {
        const { commands, errorMessage } = getPendingCommands();
        if (errorMessage) {
            toast.show({ title: errorMessage, variant: 'error' });
            return;
        }
        if (commands.length === 0) {
            setOverrides({});
            return;
        }
        saveYearMutation.mutate(commands);
    }

    const hasDirtyChanges = useMemo(() => {
        for (let m = 1; m <= 12; m++) {
            const raw = getValue(m).trim();
            const saved = savedMap.get(m);
            if (!raw && saved !== undefined) continue;
            if (raw && Number(raw) !== saved) return true;
        }
        return false;
    }, [overrides, savedMap]);

    const totalYearHours = useMemo(() => {
        let sum = 0;
        for (let m = 1; m <= 12; m++) {
            const n = Number(getValue(m));
            if (!Number.isNaN(n) && n > 0) sum += n;
        }
        return sum;
    }, [overrides, savedMap]);

    const isBusy = isLoading || saveYearMutation.isPending;

    const columns: DataTableColumn<MonthNormRow>[] = [
        {
            key: 'month',
            header: 'Месяц',
            render: (row) => row.name,
        },
        {
            key: 'weekdays',
            header: 'Будних дней (Пн–Пт)',
            align: 'right',
            render: (row) => `${row.weekdays} дн.`,
        },
        {
            key: 'suggested',
            header: 'Без праздников (8 ч)',
            align: 'right',
            className: styles.subText,
            render: (row) => `${row.suggestedHours} ч`,
        },
        {
            key: 'normHours',
            header: 'Норма часов (40 ч/нед)',
            width: 180,
            render: (row) => (
                <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="744"
                    placeholder={String(row.suggestedHours)}
                    value={getValue(row.month)}
                    onChange={(e) => handleChange(row.month, e.target.value)}
                    disabled={!canEdit || isBusy}
                />
            ),
        },
        {
            key: 'status',
            header: 'Статус',
            render: (row) => {
                const currentVal = getValue(row.month);
                const isModified =
                    currentVal.trim() !== '' && Number(currentVal) !== row.savedHours;

                if (isModified) {
                    return <span className={styles.subText}>Не сохранено</span>;
                }
                if (row.savedHours !== undefined) {
                    return <span className={styles.subText}>Сохранено</span>;
                }
                return <span className={styles.subText}>Не задано</span>;
            },
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row) =>
                canEdit && row.savedHours !== undefined ? (
                    <button
                        type="button"
                        className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                            if (window.confirm(`Удалить норму за ${row.name} ${year}?`)) {
                                deleteMutation.mutate(row.month);
                            }
                        }}
                    >
                        Удалить
                    </button>
                ) : null,
        },
    ];

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.controls}>
                    <h2 className={styles.title}>Нормы рабочего времени (база 40 ч/нед)</h2>
                    <div className={styles.yearNav} role="group" aria-label="Год">
                        <button
                            type="button"
                            className={styles.yearBtn}
                            onClick={() => handleYearChange(year - 1)}
                            disabled={year <= minYear}
                            aria-label="Предыдущий год"
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </button>
                        <span className={styles.yearValue}>{year}</span>
                        <button
                            type="button"
                            className={styles.yearBtn}
                            onClick={() => handleYearChange(year + 1)}
                            disabled={year >= maxYear}
                            aria-label="Следующий год"
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                    <span className={styles.subText}>Итого за год: {totalYearHours} ч</span>
                </div>

                {canEdit && (
                    <div className={styles.toolbarActions}>
                        <Button
                            variant="secondary"
                            onClick={() => handleFillByWeekdays(false)}
                            disabled={isBusy}
                        >
                            Заполнить пустые по будням
                        </Button>
                        <Button
                            onClick={handleSaveAll}
                            loading={saveYearMutation.isPending}
                            disabled={!hasDirtyChanges || isBusy}
                        >
                            Сохранить изменения
                        </Button>
                    </div>
                )}
            </div>

            <DataTable
                columns={columns}
                data={rows}
                rowKey={(row) => row.month}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка норм..."
                errorText={`Не удалось загрузить нормы за ${year} год`}
                minWidth={680}
            />
        </div>
    );
}
