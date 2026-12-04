import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { BonusRuleResult, bonusRulesApi, CreateBonusRuleRequest } from '../../../api/bonus-rules';
import { contractsApi } from '../../../api/contracts';
import { employeesApi } from '../../../api/employees';
import { formatDate } from '../../../utils/formatDate';
import {
    BONUS_PERIODICITY_OPTIONS,
    BONUS_TYPE_OPTIONS,
    BonusRuleFormData,
    BonusRuleFormModal,
} from './BonusRuleFormModal';
import styles from './BonusRulesPage.module.css';
import { PositionResult, positionsApi } from '../../../api/positions';

const TYPE_LABELS = Object.fromEntries(BONUS_TYPE_OPTIONS.map((o) => [o.value, o.label]));
const PERIODICITY_LABELS = Object.fromEntries(
    BONUS_PERIODICITY_OPTIONS.map((o) => [o.value, o.label])
);

const TARGET_FILTER_OPTIONS = [
    { value: 'ALL', label: 'Все правила' },
    { value: 'POSITION', label: 'По должности' },
    { value: 'CONTRACT', label: 'По договору' },
];

function formatBonusValue(r: BonusRuleResult): string {
    switch (r.type) {
        case 'PERCENT_BASE':
            return r.percentage != null ? `${r.percentage}%` : '—';
        case 'PERCENT_SALES':
            if (r.percentage != null) return `${r.percentage}%`;
            return r.ratePerUnit != null ? `${r.ratePerUnit}%` : '—';
        case 'FIXED':
            return r.fixedAmount != null ? `${r.fixedAmount} ${r.currency ?? 'BYN'}` : '—';
        case 'PER_UNIT':
            return r.ratePerUnit != null ? `${r.ratePerUnit} руб./ед.` : '—';
        default:
            return '—';
    }
}

export function BonusRulesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/bonus-rules');

    const [targetFilter, setTargetFilter] = useState<'ALL' | 'POSITION' | 'CONTRACT'>('ALL');
    const [targetId, setTargetId] = useState<string>('');
    const [filterEmployeeId, setFilterEmployeeId] = useState<string>('');
    const [filterContractId, setFilterContractId] = useState<string>('');
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<BonusRuleResult | null>(null);

    const {
        data: rules = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['bonus-rules', 'list'],
        queryFn: async () => (await bonusRulesApi.list({ page: 0, size: 500 })).items ?? [],
    });

    const { data: positions = [] } = useQuery({
        queryKey: ['positions', 'for-bonus-rules'],
        queryFn: async () => (await positionsApi.list({ page: 0, size: 500 })).content ?? [],
    });

    const { data: employees = [] } = useQuery({
        queryKey: ['employees', 'for-bonus-rules-filter'],
        queryFn: async () => (await employeesApi.list({ page: 0, size: 500 })).items ?? [],
    });

    const filterEmpIdNum = Number(filterEmployeeId);
    const hasFilterEmployee =
        filterEmployeeId !== '' && !Number.isNaN(filterEmpIdNum) && filterEmpIdNum > 0;

    const { data: filterEmployeeContracts = [], isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', filterEmpIdNum],
        queryFn: () => contractsApi.listByEmployee(filterEmpIdNum),
        enabled: targetFilter === 'CONTRACT' && hasFilterEmployee,
    });

    const positionMap = useMemo(() => {
        return new Map<number, string>(positions.map((pos: PositionResult) => [pos.id, pos.name]));
    }, [positions]);

    const employeeOptions = useMemo(
        () =>
            employees.map((emp) => {
                const fio = `${emp.surname} ${emp.name} ${emp.middleName}`.trim();
                const tab = emp.personnelNumber ? ` · таб. № ${emp.personnelNumber}` : '';
                return { value: String(emp.id), label: `${fio}${tab}` };
            }),
        [employees]
    );

    const contractOptions = useMemo(
        () =>
            filterEmployeeContracts.map((c) => {
                const num = c.contractNumber
                    ? `Договор № ${c.contractNumber}`
                    : 'Договор без номера';
                const start = c.startDate ? ` · с ${formatDate(c.startDate)}` : '';
                const status = c.active ? '' : ' · неактивен';
                return { value: String(c.id), label: `${num}${start}${status}` };
            }),
        [filterEmployeeContracts]
    );

    const filteredRules = useMemo(() => {
        if (targetFilter === 'POSITION') {
            const id = Number(targetId);
            if (!targetId || Number.isNaN(id) || id <= 0) return rules;
            return rules.filter((r) => r.positionId === id);
        }
        if (targetFilter === 'CONTRACT') {
            const contractId = Number(filterContractId);
            if (filterContractId && !Number.isNaN(contractId) && contractId > 0) {
                return rules.filter((r) => r.contractId === contractId);
            }
            if (hasFilterEmployee) {
                const ids = new Set(filterEmployeeContracts.map((c) => c.id));
                return rules.filter((r) => r.contractId != null && ids.has(r.contractId));
            }
        }
        return rules;
    }, [
        rules,
        targetFilter,
        targetId,
        filterContractId,
        hasFilterEmployee,
        filterEmployeeContracts,
    ]);

    const hasActiveFilters =
        targetFilter !== 'ALL' ||
        Boolean(targetId) ||
        Boolean(filterEmployeeId) ||
        Boolean(filterContractId);

    function resetFilters() {
        setTargetFilter('ALL');
        setTargetId('');
        setFilterEmployeeId('');
        setFilterContractId('');
    }

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['bonus-rules'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateBonusRuleRequest) => bonusRulesApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Правило премии создано', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать правило премии', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: BonusRuleFormData }) => {
            await bonusRulesApi.changeValue(id, {
                type: payload.type,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount,
                ratePerUnit: payload.ratePerUnit,
            });
            await bonusRulesApi.changeBinding(id, {
                positionId: payload.positionId,
                contractId: payload.contractId,
            });
            return bonusRulesApi.changePeriod(id, {
                validPeriodStart: payload.validPeriod.from,
                validPeriodEnd: payload.validPeriod.to,
            });
        },
        onSuccess: () => {
            toast.show({ title: 'Правило премии обновлено', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () =>
            toast.show({ title: 'Не удалось обновить правило премии', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => bonusRulesApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Правило премии удалено', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить правило премии', variant: 'error' }),
    });

    const columns: DataTableColumn<BonusRuleResult>[] = [
        { key: 'name', header: 'Название', render: (r) => r.name },
        {
            key: 'type',
            header: 'Способ расчёта',
            render: (r) => TYPE_LABELS[r.type] ?? r.type,
        },
        {
            key: 'value',
            header: 'Размер',
            render: (r) => formatBonusValue(r),
        },
        {
            key: 'periodicity',
            header: 'Периодичность',
            render: (r) => PERIODICITY_LABELS[r.periodicity] ?? r.periodicity,
        },
        {
            key: 'target',
            header: 'Назначение',
            render: (r) => {
                if (r.contractId != null) {
                    const contract = filterEmployeeContracts.find((c) => c.id === r.contractId);
                    if (contract) {
                        return contract.contractNumber
                            ? `Договор № ${contract.contractNumber}`
                            : 'Договор без номера';
                    }
                    return 'Договор';
                }
                if (r.positionId != null) {
                    return positionMap.get(r.positionId) ?? 'Должность не найдена';
                }
                return '—';
            },
        },
        {
            key: 'period',
            header: 'Период',
            render: (r) =>
                r.from || r.to
                    ? `${r.from ? formatDate(r.from) : '—'} — ${r.to ? formatDate(r.to) : 'бессрочно'}`
                    : '—',
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (r: BonusRuleResult) => (
                          <div className={styles.actionsCell}>
                              <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                      setEditing(r);
                                      setFormModalOpen(true);
                                  }}
                              >
                                  Изменить
                              </button>
                              <button
                                  type="button"
                                  className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                  onClick={() => {
                                      if (window.confirm(`Удалить правило «${r.name}»?`))
                                          deleteMutation.mutate(r.id);
                                  }}
                              >
                                  Удалить
                              </button>
                          </div>
                      ),
                  },
              ]
            : []),
    ];

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.controls}>
                    <div className={styles.filterSelectWrap}>
                        <Select
                            value={targetFilter}
                            onChange={(e) => {
                                setTargetFilter(e.target.value as 'ALL' | 'POSITION' | 'CONTRACT');
                                setTargetId('');
                                setFilterEmployeeId('');
                                setFilterContractId('');
                            }}
                            options={TARGET_FILTER_OPTIONS}
                            aria-label="Фильтр по назначению"
                        />
                    </div>

                    {targetFilter === 'POSITION' && (
                        <div className={styles.filterSelectWrap}>
                            <Select
                                value={targetId}
                                onChange={(e) => setTargetId(e.target.value)}
                                aria-label="Должность"
                            >
                                <option value="">Все должности</option>
                                {positions.map((pos) => (
                                    <option key={pos.id} value={pos.id}>
                                        {pos.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    )}

                    {targetFilter === 'CONTRACT' && (
                        <>
                            <div className={styles.filterSelectWrap}>
                                <Select
                                    value={filterEmployeeId}
                                    onChange={(e) => {
                                        setFilterEmployeeId(e.target.value);
                                        setFilterContractId('');
                                    }}
                                    aria-label="Сотрудник"
                                >
                                    <option value="">Все сотрудники</option>
                                    {employeeOptions.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>
                            </div>

                            {hasFilterEmployee && (
                                <div className={styles.filterSelectWrap}>
                                    <Select
                                        value={filterContractId}
                                        onChange={(e) => setFilterContractId(e.target.value)}
                                        disabled={contractsLoading}
                                        aria-label="Договор"
                                    >
                                        <option value="">
                                            {contractsLoading
                                                ? 'Загрузка договоров...'
                                                : 'Все договоры сотрудника'}
                                        </option>
                                        {contractOptions.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                            )}
                        </>
                    )}

                    {hasActiveFilters && (
                        <Button variant="secondary" onClick={resetFilters}>
                            Сбросить
                        </Button>
                    )}
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новое правило
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filteredRules}
                rowKey={(r) => r.id}
                minWidth={900}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка правил..."
                emptyText={
                    hasActiveFilters
                        ? 'По выбранным фильтрам правил не найдено'
                        : 'Правил премирования пока нет'
                }
            />

            <BonusRuleFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                rule={editing}
                positions={positions}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setFormModalOpen(false);
                    setEditing(null);
                }}
                onCreate={(payload) => createMutation.mutate(payload)}
                onUpdate={(id, payload) => updateMutation.mutate({ id, payload })}
            />
        </div>
    );
}
