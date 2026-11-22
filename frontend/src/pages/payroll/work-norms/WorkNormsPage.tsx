import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { UpsertWorkNormCommand, workNormsApi } from '../../../api/work-norms';
import { WorkNormFormModal } from './WorkNormFormModal';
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

export function WorkNormsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/work-norms');

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [openFor, setOpenFor] = useState<{ year: number; month: number } | null>(null);

    const queries = MONTHS.map((_, idx) => {
        const m = idx + 1;
        return useQuery({
            queryKey: ['work-norms', year, m],
            queryFn: () => workNormsApi.get(year, m).catch(() => null),
            retry: false,
        });
    });

    const normsByMonth: (number | null)[] = queries.map((q) => q.data?.normHours ?? null);

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['work-norms'] });

    const upsertMutation = useMutation({
        mutationFn: ({
            year,
            month,
            payload,
        }: {
            year: number;
            month: number;
            payload: UpsertWorkNormCommand;
        }) => workNormsApi.upsert(year, month, payload),
        onSuccess: () => {
            toast.show({ title: 'Норма сохранена', variant: 'success' });
            invalidate();
            setOpenFor(null);
        },
        onError: () => toast.show({ title: 'Не удалось сохранить норму', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: ({ year, month }: { year: number; month: number }) =>
            workNormsApi.remove(year, month),
        onSuccess: () => {
            toast.show({ title: 'Норма удалена', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить норму', variant: 'error' }),
    });

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.controls}>
                    <h2 className={styles.title}>Нормы рабочего времени</h2>
                    <select
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className={styles.yearSelect}
                        aria-label="Год"
                    >
                        {Array.from({ length: 7 }, (_, i) => now.getFullYear() - 3 + i).map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className={styles.grid}>
                {MONTHS.map((name, idx) => {
                    const m = idx + 1;
                    const value = normsByMonth[idx];
                    return (
                        <div key={m} className={styles.card}>
                            <div className={styles.cardTitle}>{name}</div>
                            <div className={styles.cardValue}>
                                {value !== null ? `${value} ч` : '—'}
                            </div>
                            {canEdit && (
                                <div className={styles.cardActions}>
                                    <button
                                        type="button"
                                        className={styles.actionBtn}
                                        onClick={() => setOpenFor({ year, month: m })}
                                    >
                                        {value !== null ? 'Изменить' : 'Задать'}
                                    </button>
                                    {value !== null && (
                                        <button
                                            type="button"
                                            className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                            onClick={() => {
                                                if (
                                                    window.confirm(
                                                        `Удалить норму за ${name} ${year}?`
                                                    )
                                                )
                                                    deleteMutation.mutate({
                                                        year,
                                                        month: m,
                                                    });
                                            }}
                                        >
                                            Удалить
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {openFor && (
                <WorkNormFormModal
                    key={`${openFor.year}-${openFor.month}`}
                    open
                    year={openFor.year}
                    month={openFor.month}
                    norm={null}
                    loading={upsertMutation.isPending}
                    onClose={() => setOpenFor(null)}
                    onConfirm={(y, m, data) =>
                        upsertMutation.mutate({ year: y, month: m, payload: data })
                    }
                />
            )}
        </div>
    );
}
