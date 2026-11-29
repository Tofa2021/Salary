import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, Select, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { CreateEmployeeCommand, EmployeeResult, employeesApi } from '../../api/employees';
import { DepartmentResult, listDepartments } from '../../api/departments';
import { positionsApi } from '../../api/positions';
import { EmployeeFormModal } from './EmployeeFormModal';
import { EmployeeActionsModal, EmployeeActionType } from './EmployeeActionsModal';
import styles from './EmployeesPage.module.css';

const EMPLOYMENT_LABELS: Record<string, string> = {
    FULL_TIME: 'Основное место',
    PART_TIME: 'Совместительство',
    CONTRACT: 'Договор подряда',
};

export function EmployeesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/employees');

    const [page, setPage] = useState(0);
    const pageSize = 15;
    const [search, setSearch] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');

    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<EmployeeResult | null>(null);
    const [actionState, setActionState] = useState<{
        employee: EmployeeResult;
        type: EmployeeActionType;
    } | null>(null);

    const deptIdNum = Number(departmentFilter);
    const hasDeptFilter = departmentFilter !== '' && !Number.isNaN(deptIdNum) && deptIdNum > 0;

    const { data, isLoading, isError } = useQuery({
        queryKey: ['employees', page, pageSize, hasDeptFilter ? deptIdNum : null],
        queryFn: () =>
            hasDeptFilter
                ? employeesApi.listByDepartment(deptIdNum, { page, size: pageSize })
                : employeesApi.list({ page, size: pageSize }),
    });

    const { data: departmentsData } = useQuery({
        queryKey: ['departments', 'all'],
        queryFn: () => listDepartments({ page: 0, size: 500 }),
    });

    const { data: positionsData } = useQuery({
        queryKey: ['positions', 'all'],
        queryFn: () => positionsApi.list({ page: 0, size: 500 }),
    });

    const departments = departmentsData?.items ?? [];
    const positions = positionsData?.content ?? [];

    const departmentMap = useMemo(() => {
        const map = new Map<number, string>();
        departments.forEach((d) => map.set(d.id, `${d.code} — ${d.name}`));
        return map;
    }, [departments]);

    const positionMap = useMemo(() => {
        const map = new Map<number, string>();
        positions.forEach((p) => map.set(p.id, p.name));
        return map;
    }, [positions]);

    const columns: DataTableColumn<EmployeeResult>[] = [
        {
            key: 'personnelNumber',
            header: 'Таб. №',
            className: 'mono',
            render: (emp: EmployeeResult) => emp.personnelNumber,
        },
        {
            key: 'fio',
            header: 'ФИО',
            render: (emp: EmployeeResult) => (
                <>
                    <div className={styles.fio}>
                        {emp.surname} {emp.name} {emp.middleName}
                    </div>
                    <div className={styles.subText}>
                        Паспорт: {emp.passportSeries}
                        {emp.passportNumber}
                    </div>
                </>
            ),
        },
        {
            key: 'contacts',
            header: 'Контакты',
            render: (emp: EmployeeResult) => (
                <>
                    <div>{emp.phone || '—'}</div>
                    <div className={styles.subText}>{emp.email || '—'}</div>
                </>
            ),
        },
        {
            key: 'deptAndPos',
            header: 'Подразделение / Должность',
            render: (emp: EmployeeResult) => {
                const deptName =
                    emp.departmentId !== null
                        ? (departmentMap.get(emp.departmentId) ??
                          `Подразделение #${emp.departmentId}`)
                        : 'Без подразделения';
                const posName =
                    emp.positionId !== null
                        ? (positionMap.get(emp.positionId) ?? `Должность #${emp.positionId}`)
                        : 'Без должности';

                return (
                    <>
                        <div>{deptName}</div>
                        <div className={styles.subText}>
                            {posName} ({EMPLOYMENT_LABELS[emp.employmentType] ?? emp.employmentType}
                            )
                        </div>
                    </>
                );
            },
        },
        {
            key: 'hireDate',
            header: 'Дата приёма',
            render: (emp: EmployeeResult) => emp.hireDate,
        },
        {
            key: 'status',
            header: 'Статус',
            render: (emp: EmployeeResult) =>
                emp.dismissalDate ? (
                    <span className={`${styles.badge} ${styles.badgeDismissed}`}>
                        Уволен ({emp.dismissalDate})
                    </span>
                ) : (
                    <span className={`${styles.badge} ${styles.badgeActive}`}>Работает</span>
                ),
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (emp: EmployeeResult) => {
                          const isDismissed = Boolean(emp.dismissalDate);
                          return (
                              <div className={styles.actionsCell}>
                                  <button
                                      type="button"
                                      className={styles.actionBtn}
                                      onClick={() => {
                                          setEditingEmployee(emp);
                                          setFormModalOpen(true);
                                      }}
                                  >
                                      Изменить
                                  </button>

                                  {!isDismissed ? (
                                      <>
                                          <button
                                              type="button"
                                              className={styles.actionBtn}
                                              onClick={() =>
                                                  setActionState({
                                                      employee: emp,
                                                      type: 'transfer',
                                                  })
                                              }
                                          >
                                              Перевод
                                          </button>
                                          <button
                                              type="button"
                                              className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                              onClick={() =>
                                                  setActionState({
                                                      employee: emp,
                                                      type: 'dismiss',
                                                  })
                                              }
                                          >
                                              Уволить
                                          </button>
                                      </>
                                  ) : (
                                      <button
                                          type="button"
                                          className={styles.actionBtn}
                                          onClick={() =>
                                              setActionState({
                                                  employee: emp,
                                                  type: 'rehire',
                                              })
                                          }
                                      >
                                          Принять снова
                                      </button>
                                  )}

                                  <button
                                      type="button"
                                      className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                      onClick={() => handleDelete(emp)}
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

    const invalidateEmployees = () => {
        queryClient.invalidateQueries({ queryKey: ['employees'] });
    };

    const createMutation = useMutation({
        mutationFn: (payload: CreateEmployeeCommand) => employeesApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Сотрудник добавлен', variant: 'success' });
            invalidateEmployees();
            setFormModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при создании сотрудника', variant: 'error' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: CreateEmployeeCommand }) =>
            employeesApi.update(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Данные сотрудника обновлены', variant: 'success' });
            invalidateEmployees();
            setEditingEmployee(null);
            setFormModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при обновлении данных', variant: 'error' });
        },
    });

    const hrActionMutation = useMutation({
        mutationFn: async ({
            employee,
            type,
            date,
            newDepartmentId,
        }: {
            employee: EmployeeResult;
            type: EmployeeActionType;
            date?: string;
            newDepartmentId?: number;
        }) => {
            if (type === 'transfer' && newDepartmentId) {
                return employeesApi.transfer(employee.id, { newDepartmentId });
            }
            if (type === 'dismiss' && date) {
                return employeesApi.dismiss(employee.id, { dismissalDate: date });
            }
            if (type === 'rehire' && date) {
                return employeesApi.rehire(employee.id, { newHireDate: date });
            }
        },
        onSuccess: () => {
            toast.show({ title: 'Кадровая операция выполнена', variant: 'success' });
            invalidateEmployees();
            setActionState(null);
        },
        onError: () => {
            toast.show({ title: 'Не удалось выполнить операцию', variant: 'error' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => employeesApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Запись удалена', variant: 'success' });
            invalidateEmployees();
        },
        onError: () => {
            toast.show({ title: 'Не удалось удалить сотрудника', variant: 'error' });
        },
    });

    const employees = (data?.items ?? []).filter((emp) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        const fullName = `${emp.surname} ${emp.name} ${emp.middleName}`.toLowerCase();
        return fullName.includes(q) || emp.personnelNumber.toLowerCase().includes(q);
    });

    function handleSaveForm(payload: CreateEmployeeCommand) {
        if (editingEmployee) {
            updateMutation.mutate({ id: editingEmployee.id, payload });
        } else {
            createMutation.mutate(payload);
        }
    }

    function handleDelete(emp: EmployeeResult) {
        const confirmed = window.confirm(
            `Удалить сотрудника ${emp.surname} ${emp.name} (таб. № ${emp.personnelNumber})?`
        );
        if (confirmed) {
            deleteMutation.mutate(emp.id);
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.filters}>
                    <div className={styles.searchBox}>
                        <Input
                            placeholder="Поиск по ФИО или табельному №..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div className={styles.filterSelectWrap}>
                        <Select
                            className={styles.select}
                            value={departmentFilter}
                            onChange={(e) => {
                                setDepartmentFilter(e.target.value);
                                setPage(0);
                            }}
                            aria-label="Фильтр по подразделению"
                        >
                            <option value="">Все подразделения</option>
                            {departments.map((dept: DepartmentResult) => (
                                <option key={dept.id} value={dept.id}>
                                    {dept.code} — {dept.name}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditingEmployee(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Добавить сотрудника
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={employees}
                rowKey={(emp) => emp.id}
                minWidth={960}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка списка сотрудников..."
                emptyText="Сотрудники не найдены"
                pagination={
                    data
                        ? {
                              page: data.number,
                              totalPages: data.totalPages,
                              totalElements: data.totalElements,
                              first: data.first,
                              last: data.last,
                              onPageChange: setPage,
                          }
                        : undefined
                }
            />

            <EmployeeFormModal
                key={editingEmployee ? `edit-${editingEmployee.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                employee={editingEmployee}
                departments={departments}
                positions={positions}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setFormModalOpen(false);
                    setEditingEmployee(null);
                }}
                onSubmit={handleSaveForm}
            />

            <EmployeeActionsModal
                key={actionState ? `${actionState.type}-${actionState.employee.id}` : 'closed'}
                open={Boolean(actionState)}
                employee={actionState?.employee ?? null}
                action={actionState?.type ?? null}
                departments={departments}
                loading={hrActionMutation.isPending}
                onClose={() => setActionState(null)}
                onConfirm={(payload) => {
                    if (!actionState) return;
                    hrActionMutation.mutate({
                        employee: actionState.employee,
                        type: actionState.type,
                        ...payload,
                    });
                }}
            />
        </div>
    );
}
