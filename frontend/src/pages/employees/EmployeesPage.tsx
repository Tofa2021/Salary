import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { CreateEmployeeCommand, EmployeeResult, employeesApi } from '../../api/employees';
import { EmployeeFormModal } from './EmployeeFormModal';
import { EmployeeActionsModal, EmployeeActionType } from './EmployeeActionsModal';
import styles from './EmployeesPage.module.css';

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
    const hasDeptFilter =
        departmentFilter.trim() !== '' && !Number.isNaN(deptIdNum) && deptIdNum > 0;

    const { data, isLoading, isError } = useQuery({
        queryKey: ['employees', page, pageSize, hasDeptFilter ? deptIdNum : null],
        queryFn: () =>
            hasDeptFilter
                ? employeesApi.listByDepartment(deptIdNum, { page, size: pageSize })
                : employeesApi.list({ page, size: pageSize }),
    });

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

    const employees = (data?.content ?? []).filter((emp) => {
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
                    <div style={{ width: 200 }}>
                        <Input
                            type="number"
                            min={1}
                            placeholder="ID подразделения"
                            value={departmentFilter}
                            onChange={(e) => {
                                setDepartmentFilter(e.target.value);
                                setPage(0);
                            }}
                        />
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

            <div className={styles.card}>
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Таб. №</th>
                                <th>ФИО</th>
                                <th>Контакты</th>
                                <th>Подразделение / Должность</th>
                                <th>Дата приёма</th>
                                <th>Статус</th>
                                {canEdit && <th style={{ textAlign: 'right' }}>Действия</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={canEdit ? 7 : 6} className={styles.emptyState}>
                                        Загрузка списка сотрудников...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={canEdit ? 7 : 6} className={styles.emptyState}>
                                        Ошибка загрузки данных. Проверьте соединение с сервером.
                                    </td>
                                </tr>
                            ) : employees.length === 0 ? (
                                <tr>
                                    <td colSpan={canEdit ? 7 : 6} className={styles.emptyState}>
                                        Сотрудники не найдены
                                    </td>
                                </tr>
                            ) : (
                                employees.map((emp) => {
                                    const isDismissed = Boolean(emp.dismissalDate);
                                    return (
                                        <tr key={emp.id}>
                                            <td className="mono">{emp.personnelNumber}</td>
                                            <td>
                                                <div className={styles.fio}>
                                                    {emp.surname} {emp.name} {emp.middleName}
                                                </div>
                                                <div className={styles.subText}>
                                                    Паспорт: {emp.passportSeries}
                                                    {emp.passportNumber}
                                                </div>
                                            </td>
                                            <td>
                                                <div>{emp.phone || '—'}</div>
                                                <div className={styles.subText}>
                                                    {emp.email || '—'}
                                                </div>
                                            </td>
                                            <td>
                                                <div>Подразделение #{emp.departmentId}</div>
                                                <div className={styles.subText}>
                                                    Должность #{emp.positionId} (
                                                    {emp.employmentType})
                                                </div>
                                            </td>
                                            <td>{emp.hireDate}</td>
                                            <td>
                                                {isDismissed ? (
                                                    <span
                                                        className={`${styles.badge} ${styles.badgeDismissed}`}
                                                    >
                                                        Уволен ({emp.dismissalDate})
                                                    </span>
                                                ) : (
                                                    <span
                                                        className={`${styles.badge} ${styles.badgeActive}`}
                                                    >
                                                        Работает
                                                    </span>
                                                )}
                                            </td>
                                            {canEdit && (
                                                <td>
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
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {data && data.totalPages > 1 && (
                    <div className={styles.pagination}>
                        <span>
                            Страница {data.number + 1} из {data.totalPages} (всего:{' '}
                            {data.totalElements})
                        </span>
                        <div className={styles.paginationBtns}>
                            <Button
                                size="sm"
                                variant="secondary"
                                disabled={data.first}
                                onClick={() => setPage((p) => Math.max(0, p - 1))}
                            >
                                Назад
                            </Button>
                            <Button
                                size="sm"
                                variant="secondary"
                                disabled={data.last}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                Вперёд
                            </Button>
                        </div>
                    </div>
                )}
            </div>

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
