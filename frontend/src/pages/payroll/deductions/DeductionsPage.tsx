import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { CreateDeductionRequest, DeductionResult, deductionsApi } from '../../../api/deductions';
import { employeesApi } from '../../../api/employees';
import { contractsApi } from '../../../api/contracts';
import {
    DEDUCTION_BASE_OPTIONS,
    DEDUCTION_TYPE_OPTIONS,
    DeductionFormData,
    DeductionFormModal,
} from './DeductionFormModal';
import styles from './DeductionsPage.module.css';
import { formatDate, formatDateRange } from '../../../utils/formatDate';

const TYPE_LABELS = Object.fromEntries(DEDUCTION_TYPE_OPTIONS.map((o) => [o.value, o.label]));
const BASE_LABELS = Object.fromEntries(DEDUCTION_BASE_OPTIONS.map((o) => [o.value, o.label]));

export function DeductionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/deductions');

    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [selectedContractId, setSelectedContractId] = useState('');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<DeductionResult | null>(null);

    const parsedEmployeeId = selectedEmployeeId ? Number(selectedEmployeeId) : null;
    const parsedContractId = selectedContractId ? Number(selectedContractId) : null;
    const hasContractFilter = parsedContractId != null && parsedContractId > 0;

    const { data: employees = [], isLoading: employeesLoading } = useQuery({
        queryKey: ['employees', 'for-deductions-filter'],
        queryFn: async () => (await employeesApi.list({ page: 0, size: 500 })).items ?? [],
    });

    const { data: employeeContracts = [], isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', parsedEmployeeId],
        queryFn: () => contractsApi.listByEmployee(parsedEmployeeId!),
        enabled: parsedEmployeeId != null && parsedEmployeeId > 0,
    });

    const employeeMap = useMemo(() => {
        const map = new Map<number, string>();
        employees.forEach((emp) =>
            map.set(emp.id, `${emp.surname} ${emp.name} ${emp.middleName}`.trim())
        );
        return map;
    }, [employees]);

    const employeeOptions = useMemo(() => {
        return employees.map((emp) => {
            const fio = [emp.surname, emp.name, emp.middleName].filter(Boolean).join(' ').trim();
            const tab = emp.personnelNumber ? ` · таб. № ${emp.personnelNumber}` : '';
            return { value: String(emp.id), label: `${fio}${tab}` };
        });
    }, [employees]);

    const contractOptions = useMemo(() => {
        return employeeContracts.map((c) => {
            const num = c.contractNumber ? `Договор № ${c.contractNumber}` : 'Договор без номера';
            const start = c.startDate ? ` · с ${formatDate(c.startDate)}` : '';
            const status = c.active ? '' : ' · неактивен';
            return { value: String(c.id), label: `${num}${start}${status}` };
        });
    }, [employeeContracts]);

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

        if (parsedEmployeeId && !hasContractFilter && employeeContracts.length > 0) {
            const empContractIds = new Set(employeeContracts.map((c) => c.id));
            list = list.filter((d) => empContractIds.has(d.contractId));
        }
        return list;
    }, [rawDeductions, parsedEmployeeId, hasContractFilter, employeeContracts]);

    const hasActiveFilters = Boolean(selectedEmployeeId || selectedContractId);

    function resetFilters() {
        setSelectedEmployeeId('');
        setSelectedContractId('');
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

    const contractColumn: DataTableColumn<DeductionResult>[] =
        parsedEmployeeId != null && parsedEmployeeId > 0
            ? [
                  {
                      key: 'contractId',
                      header: 'Договор',
                      render: (d) => {
                          const contract = employeeContracts.find((c) => c.id === d.contractId);
                          if (!contract) return '—';
                          const num = contract.contractNumber
                              ? `Договор № ${contract.contractNumber}`
                              : 'Договор без номера';
                          const fio = employeeMap.get(parsedEmployeeId);
                          return fio ? `${num} — ${fio}` : num;
                      },
                  },
              ]
            : [];

    const columns: DataTableColumn<DeductionResult>[] = [
        ...contractColumn,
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
            render: (d) => formatDateRange({ from: d.from, to: d.to }),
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
                    <div className={styles.filterSelectWrap}>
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
                            aria-label="Сотрудник"
                        />
                    </div>

                    {parsedEmployeeId != null && parsedEmployeeId > 0 && (
                        <div className={styles.filterSelectWrap}>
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
                                aria-label="Договор"
                            />
                        </div>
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
