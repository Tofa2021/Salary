import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    DataTable,
    DataTableColumn,
    Input,
    Select,
    useToast,
} from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { CreateDeductionRequest, DeductionResult, deductionsApi } from '../../../api/deductions';
import { employeesApi } from '../../../api/employees';
import { contractsApi } from '../../../api/contracts';
import { formatDateRange } from '../../../utils/formatDateRange';
import {
    DEDUCTION_BASE_OPTIONS,
    DEDUCTION_TYPE_OPTIONS,
    DeductionFormData,
    DeductionFormModal,
} from './DeductionFormModal';
import styles from './DeductionsPage.module.css';

const TYPE_LABELS = Object.fromEntries(DEDUCTION_TYPE_OPTIONS.map((o) => [o.value, o.label]));
const BASE_LABELS = Object.fromEntries(DEDUCTION_BASE_OPTIONS.map((o) => [o.value, o.label]));

export function DeductionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/deductions');

    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [selectedContractId, setSelectedContractId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<DeductionResult | null>(null);

    const parsedEmployeeId = selectedEmployeeId ? Number(selectedEmployeeId) : null;
    const parsedContractId = selectedContractId ? Number(selectedContractId) : null;
    const hasContractFilter = parsedContractId != null && parsedContractId > 0;

    const { data: employees = [], isLoading: employeesLoading } = useQuery({
        queryKey: ['employees', 'for-deductions-filter'],
        queryFn: async () => (await employeesApi.list({ page: 0, size: 200 })).items ?? [],
    });

    const { data: employeeContracts = [], isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', parsedEmployeeId],
        queryFn: () => contractsApi.listByEmployee(parsedEmployeeId!),
        enabled: parsedEmployeeId != null && parsedEmployeeId > 0,
    });

    const employeeOptions = useMemo(() => {
        return employees.map((emp) => {
            const fio = [emp.surname, emp.name, emp.middleName].filter(Boolean).join(' ').trim();
            const labelBase = fio || `Сотрудник #${emp.id}`;
            const tab = emp.personnelNumber ? ` · таб. № ${emp.personnelNumber}` : '';
            return { value: String(emp.id), label: `${labelBase}${tab}` };
        });
    }, [employees]);

    const contractOptions = useMemo(() => {
        return employeeContracts.map((c) => {
            const num = c.contractNumber ? `Договор № ${c.contractNumber}` : `Договор #${c.id}`;
            const start = c.startDate ? ` · с ${c.startDate}` : '';
            const status = c.active ? '' : ' · неактивен';
            return { value: String(c.id), label: `${num}${start}${status}` };
        });
    }, [employeeContracts]);

    const contractLabelMap = useMemo(() => {
        const selectedEmp = employees.find((e) => e.id === parsedEmployeeId);
        const empShort = selectedEmp
            ? `${selectedEmp.surname} ${selectedEmp.name.charAt(0)}.`
            : null;

        return new Map<number, string>(
            employeeContracts.map((c) => {
                const base = c.contractNumber ? `№ ${c.contractNumber}` : `#${c.id}`;
                return [c.id, empShort ? `${base} (${empShort})` : base];
            })
        );
    }, [employeeContracts, employees, parsedEmployeeId]);

    const {
        data: pageData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['deductions', hasContractFilter ? parsedContractId : 'all', page],
        queryFn: () =>
            hasContractFilter
                ? deductionsApi.listByContract(parsedContractId!, { page, size: 50 })
                : deductionsApi.list({ page, size: 50 }),
    });
    const rawDeductions = pageData?.items ?? [];

    const filteredDeductions = useMemo(() => {
        let list = rawDeductions;

        // Если выбран сотрудник, но конкретный договор не выбран — фильтруем по всем его договорам
        if (parsedEmployeeId && !hasContractFilter && employeeContracts.length > 0) {
            const empContractIds = new Set(employeeContracts.map((c) => c.id));
            list = list.filter((d) => empContractIds.has(d.contractId));
        }

        const q = searchQuery.trim().toLowerCase();
        if (!q) return list;

        return list.filter((d) => {
            const typeLabel = (TYPE_LABELS[d.type] ?? d.type).toLowerCase();
            const desc = (d.description ?? '').toLowerCase();
            const contractStr = (
                contractLabelMap.get(d.contractId) ?? `#${d.contractId}`
            ).toLowerCase();
            return (
                desc.includes(q) ||
                typeLabel.includes(q) ||
                contractStr.includes(q) ||
                String(d.contractId) === q
            );
        });
    }, [
        rawDeductions,
        parsedEmployeeId,
        hasContractFilter,
        employeeContracts,
        searchQuery,
        contractLabelMap,
    ]);

    const hasActiveFilters = Boolean(
        selectedEmployeeId || selectedContractId || searchQuery.trim()
    );

    function resetFilters() {
        setSelectedEmployeeId('');
        setSelectedContractId('');
        setSearchQuery('');
        setPage(0);
    }

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['deductions'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateDeductionRequest) => deductionsApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Удержание создано', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать удержание', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: DeductionFormData }) => {
            await deductionsApi.changeValue(id, {
                type: payload.type,
                description: payload.description,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount?.amount,
                deductionBase: payload.deductionBase,
            });
            return deductionsApi.changePeriod(id, {
                validPeriodStart: payload.validPeriod.from,
                validPeriodEnd: payload.validPeriod.to,
            });
        },
        onSuccess: () => {
            toast.show({ title: 'Удержание обновлено', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось обновить удержание', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => deductionsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Удержание удалено', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить удержание', variant: 'error' }),
    });

    const columns: DataTableColumn<DeductionResult>[] = [
        {
            key: 'contractId',
            header: 'Договор',
            render: (d) => contractLabelMap.get(d.contractId) ?? `Договор #${d.contractId}`,
        },
        { key: 'type', header: 'Вид', render: (d) => TYPE_LABELS[d.type] ?? d.type },
        { key: 'description', header: 'Описание', render: (d) => d.description },
        {
            key: 'value',
            header: 'Размер',
            render: (d) =>
                d.percentage != null
                    ? `${d.percentage}%`
                    : d.fixedAmount != null
                      ? `${d.fixedAmount} ${d.currency ?? 'BYN'}`
                      : '—',
        },
        {
            key: 'base',
            header: 'База',
            render: (d) => (d.base ? (BASE_LABELS[d.base] ?? d.base) : '—'),
        },
        {
            key: 'period',
            header: 'Период',
            render: (d) => formatDateRange({ from: d.from ?? '', to: d.to }),
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (d: DeductionResult) => (
                          <div className={styles.actionsCell}>
                              <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                      setEditing(d);
                                      setFormModalOpen(true);
                                  }}
                              >
                                  Изменить
                              </button>
                              <button
                                  type="button"
                                  className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                  onClick={() => {
                                      if (window.confirm(`Удалить удержание «${d.description}»?`))
                                          deleteMutation.mutate(d.id);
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
                    <h2 className={styles.title}>Удержания</h2>

                    <Input
                        type="search"
                        placeholder="Поиск по описанию, виду, договору..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />

                    <Select
                        value={selectedEmployeeId}
                        onChange={(e) => {
                            setSelectedEmployeeId(e.target.value);
                            setSelectedContractId('');
                            setPage(0);
                        }}
                        options={[
                            {
                                value: '',
                                label: employeesLoading
                                    ? 'Загрузка сотрудников...'
                                    : 'Все сотрудники',
                            },
                            ...employeeOptions,
                        ]}
                        disabled={employeesLoading}
                    />

                    {parsedEmployeeId != null && parsedEmployeeId > 0 && (
                        <Select
                            value={selectedContractId}
                            onChange={(e) => {
                                setSelectedContractId(e.target.value);
                                setPage(0);
                            }}
                            options={[
                                {
                                    value: '',
                                    label: contractsLoading
                                        ? 'Загрузка договоров...'
                                        : 'Все договоры сотрудника',
                                },
                                ...contractOptions,
                            ]}
                            disabled={contractsLoading}
                        />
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
                        + Новое удержание
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filteredDeductions}
                rowKey={(d) => d.id}
                minWidth={850}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка удержаний..."
                emptyText={
                    hasActiveFilters
                        ? 'По заданным фильтрам ничего не найдено'
                        : 'Удержаний пока нет'
                }
            />

            <DeductionFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                deduction={editing}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setFormModalOpen(false);
                    setEditing(null);
                }}
                onCreate={(payload) =>
                    createMutation.mutate({
                        contractId: payload.contractId,
                        type: payload.type,
                        description: payload.description,
                        percentage: payload.percentage,
                        fixedAmount: payload.fixedAmount,
                        deductionBase: payload.deductionBase,
                        validPeriodStart: payload.validPeriodStart,
                        validPeriodEnd: payload.validPeriodEnd,
                    })
                }
                onUpdate={(id, payload) => updateMutation.mutate({ id, payload })}
            />
        </div>
    );
}
