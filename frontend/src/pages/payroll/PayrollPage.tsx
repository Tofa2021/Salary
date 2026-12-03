import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, Select, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { CalculatePayrollCommand, PayrollResult, payrollsApi } from '../../api/payrolls';
import { employeesApi } from '../../api/employees';
import { PayrollCalculateModal } from './PayrollCalculateModal';
import { PayrollDetailsModal } from './PayrollDetailsModal';
import styles from './PayrollPage.module.css';

const STATUS_FILTERS = [
    { value: 'ALL', label: 'Все статусы' },
    { value: 'CALCULATED', label: 'Рассчитан' },
    { value: 'APPROVED', label: 'Утверждён' },
    { value: 'CANCELLED', label: 'Отменён' },
    { value: 'DRAFT', label: 'Черновик' },
];

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    CALCULATED: { label: 'Рассчитан', className: styles.badgeCalculated },
    APPROVED: { label: 'Утверждён', className: styles.badgeApproved },
    CANCELLED: { label: 'Отменён', className: styles.badgeCancelled },
    DRAFT: { label: 'Черновик', className: styles.badgeCalculated },
};

function toMonthInputValue(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`;
}

function parseMonthInputValue(
    value: string,
    fallbackYear: number,
    fallbackMonth: number
): {
    year: number;
    month: number;
} {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) {
        return { year: fallbackYear, month: fallbackMonth };
    }
    const parsedYear = Number(match[1]);
    const parsedMonth = Number(match[2]);
    if (parsedMonth < 1 || parsedMonth > 12) {
        return { year: fallbackYear, month: fallbackMonth };
    }
    return { year: parsedYear, month: parsedMonth };
}

export function PayrollPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls');

    const now = new Date();
    const defaultYear = now.getFullYear();
    const defaultMonth = now.getMonth() + 1;

    const [monthValue, setMonthValue] = useState<string>(
        toMonthInputValue(defaultYear, defaultMonth)
    );
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const [calcModalOpen, setCalcModalOpen] = useState(false);
    const [detailsFor, setDetailsFor] = useState<PayrollResult | null>(null);

    const { year, month } = useMemo(
        () => parseMonthInputValue(monthValue, defaultYear, defaultMonth),
        [monthValue, defaultYear, defaultMonth]
    );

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
        data: rawPayrolls,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['payrolls', year, month],
        queryFn: () => payrollsApi.list({ year, month }),
    });

    const payrolls = useMemo(() => {
        if (Array.isArray(rawPayrolls)) return rawPayrolls;
        if (rawPayrolls && Array.isArray((rawPayrolls as { items?: PayrollResult[] }).items)) {
            return (rawPayrolls as { items: PayrollResult[] }).items;
        }
        if (rawPayrolls && Array.isArray((rawPayrolls as { content?: PayrollResult[] }).content)) {
            return (rawPayrolls as { content: PayrollResult[] }).content;
        }
        return [];
    }, [rawPayrolls]);

    const filteredPayrolls = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return payrolls.filter((p) => {
            if (statusFilter !== 'ALL' && p.status !== statusFilter) {
                return false;
            }
            if (!q) return true;

            const empLabel = (
                employeeMap.get(p.employeeId) ?? `сотрудник #${p.employeeId}`
            ).toLowerCase();
            const idStr = String(p.id);
            const contractStr = String(p.contractId ?? '');
            return empLabel.includes(q) || idStr.includes(q) || contractStr.includes(q);
        });
    }, [payrolls, statusFilter, searchQuery, employeeMap]);

    const hasCustomFilters =
        statusFilter !== 'ALL' ||
        searchQuery.trim().length > 0 ||
        monthValue !== toMonthInputValue(defaultYear, defaultMonth);

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['payrolls'] });

    const calculateMutation = useMutation({
        mutationFn: (payload: CalculatePayrollCommand) => payrollsApi.calculate(payload),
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

    const deleteMutation = useMutation({
        mutationFn: (id: number) => payrollsApi.remove(id),
        onSuccess: (_, deletedId) => {
            toast.show({ title: 'Расчёт удалён', variant: 'success' });
            invalidate();
            setDetailsFor((current) => (current?.id === deletedId ? null : current));
        },
        onError: () => toast.show({ title: 'Не удалось удалить расчёт', variant: 'error' }),
    });

    const isMutating =
        approveMutation.isPending ||
        cancelMutation.isPending ||
        recalculateMutation.isPending ||
        deleteMutation.isPending;

    const columns: DataTableColumn<PayrollResult>[] = [
        {
            key: 'employee',
            header: 'Сотрудник',
            render: (p) => (
                <>
                    <div>{employeeMap.get(p.employeeId) ?? `Сотрудник #${p.employeeId}`}</div>
                    <div className={styles.subText}>
                        Расчёт #{p.id}
                        {p.contractId ? ` • Договор #${p.contractId}` : ''}
                    </div>
                </>
            ),
        },
        {
            key: 'period',
            header: 'Период',
            render: (p) => (
                <>
                    <div>
                        {p.periodStart} — {p.periodEnd}
                    </div>
                    <div className={styles.subText}>
                        Рассчитан: {p.calculatedAt ? p.calculatedAt.slice(0, 10) : '—'}
                    </div>
                </>
            ),
        },
        {
            key: 'gross',
            header: 'Начислено',
            render: (p) => (
                <div>
                    {p.gross.toFixed(2)} {p.currency}
                </div>
            ),
        },
        {
            key: 'deductions',
            header: 'Удержания',
            render: (p) => (
                <div>
                    −{p.withholdings.toFixed(2)} {p.currency}
                </div>
            ),
        },
        {
            key: 'net',
            header: 'К выплате',
            render: (p) => (
                <strong>
                    {p.net.toFixed(2)} {p.currency}
                </strong>
            ),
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
                const canModify = p.status === 'CALCULATED' || p.status === 'DRAFT';
                const canCancel = p.status === 'APPROVED';
                const canDelete = p.status === 'CANCELLED' || p.status === 'DRAFT';

                return (
                    <div className={styles.actionsCell}>
                        <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setDetailsFor(p)}
                        >
                            Детали
                        </button>
                        {canEdit && canModify && (
                            <>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    disabled={isMutating}
                                    onClick={() => recalculateMutation.mutate(p.id)}
                                >
                                    Пересчитать
                                </button>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    disabled={isMutating}
                                    onClick={() => approveMutation.mutate(p.id)}
                                >
                                    Утвердить
                                </button>
                            </>
                        )}
                        {canEdit && canCancel && (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                disabled={isMutating}
                                onClick={() => cancelMutation.mutate(p.id)}
                            >
                                Отменить
                            </button>
                        )}
                        {canEdit && canDelete && (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                disabled={isMutating}
                                onClick={() => {
                                    if (window.confirm(`Удалить расчёт #${p.id}?`)) {
                                        deleteMutation.mutate(p.id);
                                    }
                                }}
                            >
                                Удалить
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
                    <div className={styles.controlItem}>
                        <span className={styles.subText}>Месяц расчёта</span>
                        <Input
                            type="month"
                            value={monthValue}
                            onChange={(e) => {
                                if (e.target.value) setMonthValue(e.target.value);
                            }}
                        />
                    </div>
                    <div className={styles.controlItem}>
                        <span className={styles.subText}>Статус</span>
                        <Select
                            value={statusFilter}
                            options={STATUS_FILTERS}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        />
                    </div>
                    <div className={styles.controlItem}>
                        <span className={styles.subText}>Поиск</span>
                        <Input
                            type="search"
                            placeholder="ФИО, табельный, #ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    {hasCustomFilters && (
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setMonthValue(toMonthInputValue(defaultYear, defaultMonth));
                                setStatusFilter('ALL');
                                setSearchQuery('');
                            }}
                        >
                            Сбросить
                        </Button>
                    )}
                </div>
                {canEdit && (
                    <Button variant="primary" onClick={() => setCalcModalOpen(true)}>
                        + Рассчитать
                    </Button>
                )}
            </div>

            {isError ? (
                <div className={styles.errorBox}>Не удалось загрузить расчёты</div>
            ) : (
                <DataTable
                    columns={columns}
                    data={filteredPayrolls}
                    rowKey={(p) => p.id}
                    isLoading={isLoading}
                    loadingText="Загрузка расчётов..."
                    emptyText="По выбранным фильтрам расчётов не найдено"
                />
            )}

            <PayrollCalculateModal
                key={`calc-${calcModalOpen}-${year}-${month}-${employees.length}`}
                open={calcModalOpen}
                employees={employees}
                defaultYear={year}
                defaultMonth={month}
                loading={calculateMutation.isPending}
                onClose={() => setCalcModalOpen(false)}
                onConfirm={(payload) => calculateMutation.mutate(payload)}
            />

            <PayrollDetailsModal
                payroll={detailsFor}
                employeeName={
                    detailsFor
                        ? (employeeMap.get(detailsFor.employeeId) ??
                          `Сотрудник #${detailsFor.employeeId}`)
                        : ''
                }
                canEdit={canEdit}
                busy={isMutating}
                onClose={() => setDetailsFor(null)}
                onApprove={(id) => approveMutation.mutate(id)}
                onCancel={(id) => cancelMutation.mutate(id)}
                onRecalculate={(id) => recalculateMutation.mutate(id)}
                onDelete={(id) => deleteMutation.mutate(id)}
            />
        </div>
    );
}
