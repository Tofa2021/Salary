import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { CreateEmployeeCommand, EmployeeResult, employeesApi } from '../../api/employees';
import { EmployeeFormModal } from './EmployeeFormModal';
import { EmployeeActionsModal, EmployeeActionType } from './EmployeeActionsModal';
import styles from './EmployeesPage.module.css';
import { formatDate } from '../../utils/formatDate';

const PAGE_SIZE = 15;

export function EmployeesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/employees');

    const [page, setPage] = useState(0);
    const pageSize = 15;
    const [search, setSearch] = useState('');

    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<EmployeeResult | null>(null);
    const [actionState, setActionState] = useState<{
        employee: EmployeeResult;
        type: EmployeeActionType;
    } | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['employees', 'list-page'],
        queryFn: () => employeesApi.list({ page: 0, size: 1000 }),
    });

    const employees = data?.items ?? [];

    const filteredEmployees = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return employees;
        return employees.filter((emp) => {
            const fullName = `${emp.surname} ${emp.name} ${emp.middleName}`.trim().toLowerCase();
            return fullName.includes(q) || (emp.personnelNumber ?? '').toLowerCase().includes(q);
        });
    }, [employees, search]);

    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const pagedEmployees = filteredEmployees.slice(
        safePage * PAGE_SIZE,
        safePage * PAGE_SIZE + PAGE_SIZE
    );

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
                <div className={styles.fio}>
                    {emp.surname} {emp.name} {emp.middleName}
                </div>
            ),
        },
        {
            key: 'hireDate',
            header: 'Дата приёма',
            render: (emp: EmployeeResult) => formatDate(emp.hireDate),
        },
        {
            key: 'status',
            header: 'Статус',
            render: (emp: EmployeeResult) =>
                emp.dismissalDate ? (
                    <span className={`${styles.badge} ${styles.badgeDismissed}`}>
                        Уволен ({formatDate(emp.dismissalDate)})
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
        }: {
            employee: EmployeeResult;
            type: EmployeeActionType;
            date?: string;
            newDepartmentId?: number;
        }) => {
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
                <div className={styles.controls}>
                    <div className={styles.searchBox}>
                        <Input
                            placeholder="Поиск по ФИО или табельному №..."
                            aria-label="Поиск по ФИО или табельному номеру"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(0);
                            }}
                        />
                    </div>

                    {search.trim() && (
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setSearch('');
                                setPage(0);
                            }}
                        >
                            Сбросить
                        </Button>
                    )}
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
                data={pagedEmployees}
                rowKey={(emp) => emp.id}
                minWidth={960}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка списка сотрудников..."
                emptyText={search.trim() ? 'Сотрудники не найдены' : 'Сотрудников пока нет'}
                pagination={
                    filteredEmployees.length > PAGE_SIZE
                        ? {
                              page: safePage,
                              totalPages,
                              totalElements: filteredEmployees.length,
                              first: safePage === 0,
                              last: safePage >= totalPages - 1,
                              onPageChange: setPage,
                          }
                        : undefined
                }
            />

            <EmployeeFormModal
                key={editingEmployee ? `edit-${editingEmployee.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                employee={editingEmployee}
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
