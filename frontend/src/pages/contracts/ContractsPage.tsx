import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import {
    CreateEmploymentContractCommand,
    EmploymentContractResult,
    TransferRequest,
    UpdateEmploymentContractCommand,
    contractsApi,
} from '../../api/contracts';
import { employeesApi } from '../../api/employees';
import { ContractFormModal } from './ContractFormModal';
import { ContractActionType, ContractActionsModal } from './ContractActionsModal';
import styles from './ContractsPage.module.css';
import { ContractType, ContractTypeLabels, PaymentSystem } from '../../types/contracts';
import { listDepartments } from '../../api/departments';
import { positionsApi } from '../../api/positions';
import { TransferContractModal } from './TransferContractModal';
import { formatDate } from '../../utils/formatDate';

type ViewMode = 'employee' | 'expiring';

const STATUS_LABELS = {
    active: { label: 'Действует', className: styles.badgeActive },
    inactive: { label: 'Истёк', className: styles.badgeExpired },
} as const;

export function ContractsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/contracts');

    const [mode, setMode] = useState<ViewMode>('employee');
    const [expiringDays, setExpiringDays] = useState(30);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');

    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingContract, setEditingContract] = useState<EmploymentContractResult | null>(null);
    const [actionState, setActionState] = useState<{
        contract: EmploymentContractResult;
        type: ContractActionType;
    } | null>(null);

    const { data: employeesData } = useQuery({
        queryKey: ['employees', 'all'],
        queryFn: () => employeesApi.list({ page: 0, size: 500 }),
    });

    const employees = employeesData?.items ?? [];

    const { data: departmentsData } = useQuery({
        queryKey: ['departments', 'all'],
        queryFn: () => listDepartments({ page: 0, size: 50 }),
    });

    const departments = departmentsData?.items ?? [];

    const { data: positionsData } = useQuery({
        queryKey: ['positions', 'all'],
        queryFn: () => positionsApi.list({ page: 0, size: 50 }),
    });

    const positions = positionsData?.content ?? [];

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

    const empIdNum = Number(selectedEmployeeId);
    const hasEmployeeSelected =
        selectedEmployeeId !== '' && !Number.isNaN(empIdNum) && empIdNum > 0;

    const [transferContract, setTransferContract] = useState<EmploymentContractResult | null>(null);

    const transferMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: TransferRequest }) =>
            contractsApi.transfer(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Договор переведён', variant: 'success' });
            invalidateContracts();
            setTransferContract(null);
        },
        onError: () => toast.show({ title: 'Не удалось перевести', variant: 'error' }),
    });

    const {
        data: contracts = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['contracts', mode, mode === 'expiring' ? expiringDays : empIdNum],
        queryFn: () =>
            mode === 'expiring'
                ? contractsApi.getExpiring(expiringDays)
                : contractsApi.listByEmployee(empIdNum),
        enabled: mode === 'expiring' || hasEmployeeSelected,
    });

    const invalidateContracts = () => {
        queryClient.invalidateQueries({ queryKey: ['contracts'] });
    };

    const createMutation = useMutation({
        mutationFn: (payload: CreateEmploymentContractCommand) => contractsApi.create(payload),
        onSuccess: (created) => {
            toast.show({ title: 'Договор создан', variant: 'success' });
            invalidateContracts();
            setFormModalOpen(false);
            setMode('employee');
            setSelectedEmployeeId(String(created.employeeId));
        },
        onError: () => {
            toast.show({ title: 'Ошибка при создании договора', variant: 'error' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: UpdateEmploymentContractCommand }) =>
            contractsApi.update(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Условия договора обновлены', variant: 'success' });
            invalidateContracts();
            setEditingContract(null);
            setFormModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при обновлении договора', variant: 'error' });
        },
    });

    const promoteMutation = useMutation({
        mutationFn: ({ id, date }: { id: number; date: string }) =>
            contractsApi.promoteToMainJob(id, { effectiveDate: date }),
        onSuccess: () => {
            toast.show({ title: 'Договор стал основным', variant: 'success' });
            invalidateContracts();
        },
        onError: () =>
            toast.show({ title: 'Не удалось изменить основной договор', variant: 'error' }),
    });

    const actionMutation = useMutation({
        mutationFn: async ({
            contract,
            type,
            date,
        }: {
            contract: EmploymentContractResult;
            type: ContractActionType;
            date: string;
        }) => {
            if (type === 'extend') {
                return contractsApi.extend(contract.id, { newEndDate: date });
            }
            return contractsApi.terminate(contract.id, { terminationDate: date });
        },
        onSuccess: () => {
            toast.show({ title: 'Операция по договору выполнена', variant: 'success' });
            invalidateContracts();
            setActionState(null);
        },
        onError: () => {
            toast.show({ title: 'Не удалось выполнить операцию', variant: 'error' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => contractsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Договор удалён', variant: 'success' });
            invalidateContracts();
        },
        onError: () => {
            toast.show({ title: 'Не удалось удалить договор', variant: 'error' });
        },
    });

    function handleDelete(contract: EmploymentContractResult) {
        if (window.confirm(`Удалить договор № ${contract.contractNumber}?`)) {
            deleteMutation.mutate(contract.id);
        }
    }

    const columns: DataTableColumn<EmploymentContractResult>[] = [
        {
            key: 'number',
            header: '№ Договора',
            render: (c) => {
                return (
                    <>
                        <div className="mono">{c.contractNumber}</div>
                        <div className={styles.subText}>
                            {ContractTypeLabels[c.contractType as ContractType] ?? c.contractType}
                            {'   '}
                            {c.mainJob ? 'Основной' : 'Совместительство'}
                        </div>
                    </>
                );
            },
        },
        {
            key: 'employee',
            header: 'Сотрудник',
            render: (c) => employeeMap.get(c.employeeId) ?? 'Сотрудник не найден',
        },
        {
            key: 'dates',
            header: 'Срок действия',
            render: (c) => (
                <>
                    <div>с {formatDate(c.startDate)}</div>
                    <div className={styles.subText}>
                        {c.endDate ? `по ${formatDate(c.endDate)}` : 'Бессрочно'}
                    </div>
                </>
            ),
        },
        {
            key: 'payment',
            header: 'Оплата и норма',
            render: (c) => {
                let paymentText: string;
                switch (c.paymentSystem) {
                    case PaymentSystem.HOURLY_RATE:
                        paymentText = `${c.rateAmount} руб/ч`;
                        break;
                    case PaymentSystem.MONTHLY_SALARY:
                        paymentText = `${c.rateAmount} руб/месяц`;
                        break;
                    default:
                        paymentText = '-';
                        break;
                }

                return (
                    <>
                        <div>{paymentText}</div>
                        <div className={styles.subText}>{c.workHoursPerWeek} ч/неделю</div>
                    </>
                );
            },
        },
        {
            key: 'status',
            header: 'Статус',
            render: (c) => {
                const st = c.active ? STATUS_LABELS.active : STATUS_LABELS.inactive;
                return <span className={`${styles.badge} ${st.className}`}>{st.label}</span>;
            },
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (c: EmploymentContractResult) => {
                          return (
                              <div className={styles.actionsCell}>
                                  <button
                                      type="button"
                                      className={styles.actionBtn}
                                      onClick={() => {
                                          setEditingContract(c);
                                          setFormModalOpen(true);
                                      }}
                                  >
                                      Условия
                                  </button>

                                  {c.active && (
                                      <>
                                          <button
                                              type="button"
                                              className={styles.actionBtn}
                                              onClick={() =>
                                                  setActionState({
                                                      contract: c,
                                                      type: 'extend',
                                                  })
                                              }
                                          >
                                              Продлить
                                          </button>
                                          <button
                                              type="button"
                                              className={styles.actionBtn}
                                              onClick={() => setTransferContract(c)}
                                          >
                                              Перевести
                                          </button>
                                          <button
                                              type="button"
                                              className={styles.actionBtn}
                                              onClick={() => {
                                                  const date = new Date()
                                                      .toISOString()
                                                      .slice(0, 10);
                                                  if (
                                                      window.confirm(
                                                          `Сделать договор № ${c.contractNumber} основным с ${date}?`
                                                      )
                                                  ) {
                                                      promoteMutation.mutate({ id: c.id, date });
                                                  }
                                              }}
                                          >
                                              Сделать основным
                                          </button>
                                          <button
                                              type="button"
                                              className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                              onClick={() =>
                                                  setActionState({
                                                      contract: c,
                                                      type: 'terminate',
                                                  })
                                              }
                                          >
                                              Расторгнуть
                                          </button>
                                      </>
                                  )}

                                  <button
                                      type="button"
                                      className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                      onClick={() => handleDelete(c)}
                                  >
                                      Удалить
                                  </button>
                              </div>
                          );
                      },
                  },
              ]
            : []),
    ];

    const emptyText =
        mode === 'employee' && !hasEmployeeSelected
            ? 'Выберите сотрудника в списке выше, чтобы просмотреть его договоры'
            : mode === 'expiring'
              ? `Нет договоров, истекающих в ближайшие ${expiringDays} дн.`
              : 'У выбранного сотрудника нет договоров';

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
                            aria-selected={mode === 'expiring'}
                            className={`${styles.tabBtn} ${
                                mode === 'expiring' ? styles.tabBtnActive : ''
                            }`}
                            onClick={() => setMode('expiring')}
                        >
                            Истекающие договоры
                        </button>
                    </div>

                    {mode === 'expiring' ? (
                        <div className={styles.filterSelectWrap}>
                            <Select
                                value={String(expiringDays)}
                                onChange={(e) => setExpiringDays(Number(e.target.value))}
                                aria-label="Горизонт истечения"
                            >
                                <option value="7">Истекают в ближайшие 7 дней</option>
                                <option value="14">Истекают в ближайшие 14 дней</option>
                                <option value="30">Истекают в ближайшие 30 дней</option>
                                <option value="60">Истекают в ближайшие 60 дней</option>
                                <option value="90">Истекают в ближайшие 90 дней</option>
                            </Select>
                        </div>
                    ) : (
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
                    )}
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditingContract(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новый договор
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={contracts}
                rowKey={(c) => c.id}
                minWidth={900}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка договоров..."
                emptyText={emptyText}
            />

            <ContractFormModal
                key={editingContract ? `edit-${editingContract.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                contract={editingContract}
                employees={employees}
                departments={departments}
                positions={positions}
                defaultEmployeeId={hasEmployeeSelected ? empIdNum : null}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setFormModalOpen(false);
                    setEditingContract(null);
                }}
                onCreate={(payload) => createMutation.mutate(payload)}
                onUpdate={(id, payload) => updateMutation.mutate({ id, payload })}
            />

            <ContractActionsModal
                key={actionState ? `${actionState.type}-${actionState.contract.id}` : 'closed'}
                open={Boolean(actionState)}
                contract={actionState?.contract ?? null}
                action={actionState?.type ?? null}
                loading={actionMutation.isPending}
                onClose={() => setActionState(null)}
                onConfirm={(date) => {
                    if (!actionState) return;
                    actionMutation.mutate({
                        contract: actionState.contract,
                        type: actionState.type,
                        date,
                    });
                }}
            />

            <TransferContractModal
                key={transferContract?.id ?? 'closed'}
                open={Boolean(transferContract)}
                contract={transferContract}
                departments={departments}
                positions={positions}
                loading={transferMutation.isPending}
                onClose={() => setTransferContract(null)}
                onConfirm={(payload) => {
                    if (!transferContract) return;
                    transferMutation.mutate({ id: transferContract.id, payload });
                }}
            />
        </div>
    );
}
