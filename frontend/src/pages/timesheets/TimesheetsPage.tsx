import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import {
    CreateTimeSheetCommand,
    TimeSheetEntryCommand,
    TimeSheetEntryType,
    TimeSheetResult,
    TimeSheetStatus,
    timesheetsApi,
} from '../../api/timesheets';
import { employeesApi } from '../../api/employees';
import { TimeSheetFormModal } from './TimeSheetFormModal';
import { TimesheetEntryModal } from './TimesheetEntryModal';
import styles from './TimesheetsPage.module.css';
import { contractsApi, EmploymentContractResult } from '../../api/contracts';

type ViewMode = 'employee' | 'period';

const STATUS_LABELS: Record<TimeSheetStatus, { label: string; className: string }> = {
    DRAFT: { label: 'Черновик', className: styles.badgeDraft },
    SUBMITTED: { label: 'На согласовании', className: styles.badgeSubmitted },
    APPROVED: { label: 'Утверждён', className: styles.badgeApproved },
    REJECTED: { label: 'Отклонён', className: styles.badgeRejected },
};

const ENTRY_TYPE_LABELS: Record<TimeSheetEntryType, string> = {
    REGULAR: 'Рабочий день',
    OVERTIME: 'Сверхурочные',
    NIGHT: 'Ночные часы',
    HOLIDAY: 'Праздничные / выходные',
    VACATION: 'Отпуск',
    SICK: 'Больничный',
    DAY_OFF: 'Отгул',
};

function firstDayOfMonth(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

function lastDayOfMonth(): string {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(
        last.getDate()
    ).padStart(2, '0')}`;
}

export function TimesheetsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/timesheets');

    const [mode, setMode] = useState<ViewMode>('employee');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
    const [periodStart, setPeriodStart] = useState(firstDayOfMonth());
    const [periodEnd, setPeriodEnd] = useState(lastDayOfMonth());

    const [formModalOpen, setFormModalOpen] = useState(false);
    const [entryModalFor, setEntryModalFor] = useState<TimeSheetResult | null>(null);
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const { data: employeesData } = useQuery({
        queryKey: ['employees', 'all'],
        queryFn: () => employeesApi.list({ page: 0, size: 200 }),
    });
    const employees = employeesData?.items ?? [];

    const empIdNum = Number(selectedEmployeeId);
    const hasEmployeeSelected =
        selectedEmployeeId !== '' && !Number.isNaN(empIdNum) && empIdNum > 0;

    const { data: contractsData } = useQuery({
        queryKey: ['contracts', 'by-employee', empIdNum],
        queryFn: () => contractsApi.listByEmployee(empIdNum),
        enabled: hasEmployeeSelected,
    });
    const contracts: EmploymentContractResult[] = contractsData ?? [];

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

    const contractLabel = (contractId: number) =>
        contracts.find((c) => c.id === contractId)?.contractNumber ?? `Договор #${contractId}`;

    const {
        data: page,
        isLoading,
        isError,
    } = useQuery({
        queryKey: [
            'timesheets',
            mode,
            mode === 'employee' ? empIdNum : `${periodStart}:${periodEnd}`,
        ],
        queryFn: () =>
            mode === 'employee'
                ? timesheetsApi.listByEmployee(empIdNum)
                : timesheetsApi.listByPeriod(periodStart, periodEnd),
        enabled: mode === 'employee' ? hasEmployeeSelected : Boolean(periodStart && periodEnd),
    });

    const timesheets = page?.items ?? [];

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['timesheets'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateTimeSheetCommand) => timesheetsApi.create(payload),
        onSuccess: (created) => {
            toast.show({ title: 'Табель создан', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
            setMode('employee');
            const contract = contracts.find((c) => c.id === created.contractId);
            if (contract) setSelectedEmployeeId(String(contract.employeeId));
        },
        onError: () => toast.show({ title: 'Не удалось создать табель', variant: 'error' }),
    });

    const addEntryMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: TimeSheetEntryCommand }) =>
            timesheetsApi.addEntry(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Запись добавлена', variant: 'success' });
            invalidate();
            setEntryModalFor(null);
        },
        onError: () => toast.show({ title: 'Не удалось добавить запись', variant: 'error' }),
    });

    const removeEntryMutation = useMutation({
        mutationFn: ({ id, entryId }: { id: number; entryId: number }) =>
            timesheetsApi.removeEntry(id, entryId),
        onSuccess: () => {
            toast.show({ title: 'Запись удалена', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить запись', variant: 'error' }),
    });

    const submitMutation = useMutation({
        mutationFn: (id: number) => timesheetsApi.submit(id),
        onSuccess: () => {
            toast.show({ title: 'Табель отправлен на согласование', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось отправить табель', variant: 'error' }),
    });

    const approveMutation = useMutation({
        mutationFn: (id: number) => timesheetsApi.approve(id),
        onSuccess: () => {
            toast.show({ title: 'Табель утверждён', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось утвердить табель', variant: 'error' }),
    });

    const rejectMutation = useMutation({
        mutationFn: (id: number) => timesheetsApi.reject(id),
        onSuccess: () => {
            toast.show({ title: 'Табель отклонён', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось отклонить табель', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => timesheetsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Табель удалён', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить табель', variant: 'error' }),
    });

    function handleDelete(ts: TimeSheetResult) {
        if (window.confirm(`Удалить табель за ${ts.periodStart} — ${ts.periodEnd}?`)) {
            deleteMutation.mutate(ts.id);
        }
    }

    console.log('selectedEmployeeId:', selectedEmployeeId);
    console.log('empIdNum:', empIdNum);
    console.log('hasEmployeeSelected:', hasEmployeeSelected);

    const columns: DataTableColumn<TimeSheetResult>[] = [
        {
            key: 'period',
            header: 'Период',
            render: (t) => (
                <>
                    <div>
                        {t.periodStart} — {t.periodEnd}
                    </div>
                    <div className={styles.subText}>Часов: {t.totalHours}</div>
                </>
            ),
        },
        {
            key: 'contract',
            header: 'Договор',
            render: (t) => <span className={styles.subText}>{contractLabel(t.contractId)}</span>,
        },
        {
            key: 'breakdown',
            header: 'По типам',
            render: (t) => {
                const entries = Object.entries(t.hoursByType ?? {});
                if (entries.length === 0) return <span className={styles.subText}>—</span>;
                return (
                    <div className={styles.subText}>
                        {entries
                            .map(
                                ([k, v]) =>
                                    `${ENTRY_TYPE_LABELS[k as TimeSheetEntryType] ?? k}: ${v}`
                            )
                            .join(' • ')}
                    </div>
                );
            },
        },
        {
            key: 'status',
            header: 'Статус',
            render: (t) => {
                const st = STATUS_LABELS[t.status] ?? {
                    label: t.status,
                    className: styles.badgeDraft,
                };
                return <span className={`${styles.badge} ${st.className}`}>{st.label}</span>;
            },
        },
        {
            key: 'actions',
            header: 'Действия',
            align: 'right',
            render: (t) => {
                const isDraft = t.status === 'DRAFT';
                const isSubmitted = t.status === 'SUBMITTED';
                return (
                    <div className={styles.actionsCell}>
                        <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                        >
                            {expandedId === t.id ? 'Скрыть' : 'Записи'}
                        </button>

                        {canEdit && isDraft && (
                            <>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    onClick={() => setEntryModalFor(t)}
                                >
                                    + Запись
                                </button>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    onClick={() => submitMutation.mutate(t.id)}
                                >
                                    Отправить
                                </button>
                            </>
                        )}

                        {canEdit && isSubmitted && (
                            <>
                                <button
                                    type="button"
                                    className={styles.actionBtn}
                                    onClick={() => approveMutation.mutate(t.id)}
                                >
                                    Утвердить
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                    onClick={() => rejectMutation.mutate(t.id)}
                                >
                                    Отклонить
                                </button>
                            </>
                        )}

                        {canEdit && (
                            <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                onClick={() => handleDelete(t)}
                            >
                                Удалить
                            </button>
                        )}
                    </div>
                );
            },
        },
    ];

    const emptyText =
        mode === 'employee' && !hasEmployeeSelected
            ? 'Выберите сотрудника, чтобы увидеть его табели'
            : 'За выбранный период табелей нет';

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.controls}>
                    <div className={styles.tabs} role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'employee'}
                            className={`${styles.tabBtn} ${
                                mode === 'employee' ? styles.tabBtnActive : ''
                            }`}
                            onClick={() => setMode('employee')}
                        >
                            По сотруднику
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'period'}
                            className={`${styles.tabBtn} ${
                                mode === 'period' ? styles.tabBtnActive : ''
                            }`}
                            onClick={() => setMode('period')}
                        >
                            По периоду
                        </button>
                    </div>

                    {mode === 'employee' ? (
                        <div className={styles.filterSelectWrap}>
                            <Select
                                value={selectedEmployeeId}
                                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                aria-label="Выберите сотрудника"
                            >
                                <option value="">Выберите сотрудника...</option>
                                {employees.map((emp) => (
                                    <option key={emp.id} value={emp.id}>
                                        {emp.personnelNumber} — {emp.surname} {emp.name}{' '}
                                        {emp.middleName}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    ) : (
                        <div className={styles.periodRange}>
                            <input
                                type="date"
                                value={periodStart}
                                onChange={(e) => setPeriodStart(e.target.value)}
                                aria-label="Начало периода"
                            />
                            <span className={styles.rangeSep}>—</span>
                            <input
                                type="date"
                                value={periodEnd}
                                onChange={(e) => setPeriodEnd(e.target.value)}
                                aria-label="Конец периода"
                            />
                        </div>
                    )}
                </div>

                {canEdit && <Button onClick={() => setFormModalOpen(true)}>+ Новый табель</Button>}
            </div>

            <DataTable
                columns={columns}
                data={timesheets}
                rowKey={(t) => t.id}
                minWidth={900}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка табелей..."
                emptyText={emptyText}
            />

            {expandedId !== null &&
                (() => {
                    const ts = timesheets.find((x) => x.id === expandedId);
                    if (!ts) return null;
                    return (
                        <div className={styles.entriesPanel}>
                            <div className={styles.entriesHeader}>
                                Записи табеля {ts.periodStart} — {ts.periodEnd}
                            </div>
                            {ts.entries.length === 0 ? (
                                <div className={styles.subText}>Записей нет</div>
                            ) : (
                                <table className={styles.entriesTable}>
                                    <thead>
                                        <tr>
                                            <th>Дата</th>
                                            <th>Часы</th>
                                            <th>Тип</th>
                                            <th />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ts.entries.map((e) => (
                                            <tr key={e.id}>
                                                <td>{e.date}</td>
                                                <td>{e.hours}</td>
                                                <td>{ENTRY_TYPE_LABELS[e.type] ?? e.type}</td>
                                                <td className={styles.entriesActions}>
                                                    {canEdit && ts.status === 'DRAFT' && (
                                                        <button
                                                            type="button"
                                                            className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                                            onClick={() =>
                                                                removeEntryMutation.mutate({
                                                                    id: ts.id,
                                                                    entryId: e.id,
                                                                })
                                                            }
                                                        >
                                                            Удалить
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    );
                })()}

            <TimeSheetFormModal
                key={`create-${formModalOpen}`}
                open={formModalOpen}
                employees={employees}
                defaultEmployeeId={hasEmployeeSelected ? empIdNum : null}
                loading={createMutation.isPending}
                onClose={() => setFormModalOpen(false)}
                onCreate={(payload) => createMutation.mutate(payload)}
            />

            <TimesheetEntryModal
                key={entryModalFor ? `entry-${entryModalFor.id}` : 'closed'}
                open={Boolean(entryModalFor)}
                loading={addEntryMutation.isPending}
                onClose={() => setEntryModalFor(null)}
                onConfirm={(payload) => {
                    if (!entryModalFor) return;
                    addEntryMutation.mutate({ id: entryModalFor.id, payload });
                }}
            />
        </div>
    );
}
