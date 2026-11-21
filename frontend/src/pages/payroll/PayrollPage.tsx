import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import {
    CalculatePayrollRequest,
    PayrollResult,
    PayrollStatus,
    payrollsApi,
} from '../../api/payrolls';
import { employeesApi } from '../../api/employees';
import { formatMoney } from '../../types/moneys';
import { PayrollCalculateModal } from './PayrollCalculateModal';
import { PayrollDetailsModal } from './PayrollDetailsModal';
import styles from './PayrollPage.module.css';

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

const STATUS_LABELS: Record<PayrollStatus, { label: string; className: string }> = {
    CALCULATED: { label: 'Рассчитан', className: styles.badgeCalculated },
    APPROVED: { label: 'Утверждён', className: styles.badgeApproved },
    CANCELLED: { label: 'Отменён', className: styles.badgeCancelled },
};

export function PayrollPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls');

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);

    const [calcModalOpen, setCalcModalOpen] = useState(false);
    const [detailsFor, setDetailsFor] = useState<PayrollResult | null>(null);

    const { data: employeesData } = useQuery({
        queryKey: ['employees', 'all'],
        queryFn: () => employeesApi.list({ page: 0, size: 500 }),
    });
    const employees = employeesData?.items ?? [];

    const employeeMap = useMemo(() => {
        const map = new Map<number, string>();
        employees.forEach((emp) =>
            map.set(
                emp.id,
                `${emp.surname} ${emp.name} ${emp.middleName}`.trim() + ` (${emp.personnelNumber})`
            )
        );
        return map;
    }, [employees]);

    const {
        data: payrolls = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['payrolls', year, month],
        queryFn: () => payrollsApi.listByPeriod(year, month),
    });

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['payrolls'] });

    const calculateMutation = useMutation({
        mutationFn: (payload: CalculatePayrollRequest) => payrollsApi.calculate(payload),
        onSuccess: (created) => {
            toast.show({ title: 'Зарплата рассчитана', variant: 'success' });
            invalidate();
            setCalcModalOpen(false);
            setDetailsFor(created);
        },
        onError: () => toast.show({ title: 'Не удалось рассчитать зарплату', variant: 'error' }),
    });

    const approveMutation = useMutation({
        mutationFn: (id: number) => payrollsApi.approve(id),
        onSuccess: (updated) => {
            toast.show({ title: 'Расчёт утверждён', variant: 'success' });
            invalidate();
            setDetailsFor(updated);
        },
        onError: () => toast.show({ title: 'Не удалось утвердить расчёт', variant: 'error' }),
    });

    const cancelMutation = useMutation({
        mutationFn: (id: number) => payrollsApi.cancel(id),
        onSuccess: (updated) => {
            toast.show({ title: 'Расчёт отменён', variant: 'success' });
            invalidate();
            setDetailsFor(updated);
        },
        onError: () => toast.show({ title: 'Не удалось отменить расчёт', variant: 'error' }),
    });

    const recalculateMutation = useMutation({
        mutationFn: (id: number) => payrollsApi.recalculate(id),
        onSuccess: (updated) => {
            toast.show({ title: 'Расчёт пересчитан', variant: 'success' });
            invalidate();
            setDetailsFor(updated);
        },
        onError: () => toast.show({ title: 'Не удалось пересчитать', variant: 'error' }),
    });

    const columns: DataTableColumn<PayrollResult>[] = [
        {
            key: 'employee',
            header: 'Сотрудник',
            render: (p) => employeeMap.get(p.employeeId) ?? `Сотрудник #${p.employeeId}`,
        },
        {
            key: 'period',
            header: 'Период',
            render: (p) => (
                <>
                    <div>
                        {MONTHS[p.period.month - 1]} {p.period.year}
                    </div>
                    <div className={styles.subText}>Рассчитан: {p.calculatedAt?.slice(0, 10)}</div>
                </>
            ),
        },
        {
            key: 'gross',
            header: 'Начислено',
            render: (p) => (
                <>
                    <div>{formatMoney(p.gross)}</div>
                    <div className={styles.subText}>База: {formatMoney(p.base)}</div>
                </>
            ),
        },
        {
            key: 'deductions',
            header: 'Удержания',
            render: (p) => (
                <>
                    <div>Налог: −{formatMoney(p.tax)}</div>
                    <div className={styles.subText}>
                        Соц: −{formatMoney(p.socialEmployee)}
                        {p.deductions.length > 0 && ` • прочее: ${p.deductions.length}`}
                    </div>
                </>
            ),
        },
        {
            key: 'net',
            header: 'К выплате',
            render: (p) => <strong>{formatMoney(p.net)}</strong>,
        },
        {
            key: 'status',
            header: 'Статус',
            render: (p) => {
                const st = STATUS_LABELS[p.status] ?? {
                    label: p.status,
                    className: styles.badgeCalculated,
                };
                return <span className={`${styles.badge} ${st.className}`}>{st.label}</span>;
            },
        },
        {
            key: 'actions',
            header: 'Действия',
            align: 'right',
            render: (p) => {
                const isCalculated = p.status === 'CALCULATED';
                const isApproved = p.status === 'APPROVED';
                return (
                    <div className={styles.actionsCell}>
                        <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setDetailsFor(p)}
                        >
                            Детали
                        </button>
                        {canEdit && isCalculated && (
                            <>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    onClick={() => recalculateMutation.mutate(p.id)}
                                >
                                    Пересчитать
                                </button>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    onClick={() => approveMutation.mutate(p.id)}
                                >
                                    Утвердить
                                </button>
                            </>
                        )}
                        {canEdit && isApproved && (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                onClick={() => cancelMutation.mutate(p.id)}
                            >
                                Отменить
                            </button>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.controls}>
                    <div className={styles.periodPicker}>
                        <Select
                            value={String(month)}
                            onChange={(e) => setMonth(Number(e.target.value))}
                            aria-label="Месяц"
                        >
                            {MONTHS.map((m, i) => (
                                <option key={m} value={i + 1}>
                                    {m}
                                </option>
                            ))}
                        </Select>
                        <Select
                            value={String(year)}
                            onChange={(e) => setYear(Number(e.target.value))}
                            aria-label="Год"
                        >
                            {Array.from({ length: 7 }, (_, i) => now.getFullYear() - 3 + i).map(
                                (y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                )
                            )}
                        </Select>
                    </div>
                    <div className={styles.summary}>
                        Всего: <strong>{payrolls.length}</strong> расчёт(ов)
                    </div>
                </div>

                {canEdit && <Button onClick={() => setCalcModalOpen(true)}>+ Рассчитать</Button>}
            </div>

            <DataTable
                columns={columns}
                data={payrolls}
                rowKey={(p) => p.id}
                minWidth={1100}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка расчётов..."
                emptyText={`За ${MONTHS[month - 1]} ${year} расчётов нет`}
            />

            <PayrollCalculateModal
                key={`calc-${calcModalOpen}`}
                open={calcModalOpen}
                employees={employees}
                loading={calculateMutation.isPending}
                onClose={() => setCalcModalOpen(false)}
                onConfirm={(payload) => calculateMutation.mutate(payload)}
            />

            <PayrollDetailsModal
                key={detailsFor ? `details-${detailsFor.id}` : 'closed'}
                open={Boolean(detailsFor)}
                payroll={detailsFor}
                loading={
                    approveMutation.isPending ||
                    cancelMutation.isPending ||
                    recalculateMutation.isPending
                }
                onClose={() => setDetailsFor(null)}
                onApprove={() => detailsFor && approveMutation.mutate(detailsFor.id)}
                onCancel={() => detailsFor && cancelMutation.mutate(detailsFor.id)}
                onRecalculate={() => detailsFor && recalculateMutation.mutate(detailsFor.id)}
            />
        </div>
    );
}
