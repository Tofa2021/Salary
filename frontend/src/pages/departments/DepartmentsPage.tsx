import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import {
    CreateDepartmentCommand,
    DepartmentResult,
    createDepartment,
    deleteDepartment,
    listDepartments,
    updateDepartment,
} from '../../api/departments';
import { DepartmentFormModal } from './DepartmentFormModal';
import styles from './DepartmentsPage.module.css';

export function DepartmentsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/departments');

    const [page, setPage] = useState(0);
    const pageSize = 20;
    const [search, setSearch] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingDepartment, setEditingDepartment] = useState<DepartmentResult | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['departments', page, pageSize],
        queryFn: () => listDepartments({ page, size: pageSize }),
    });

    const { data: allData } = useQuery({
        queryKey: ['departments', 'all'],
        queryFn: () => listDepartments({ page: 0, size: 500 }),
    });

    const departmentMap = useMemo(() => {
        const map = new Map<number, DepartmentResult>();
        (allData?.items ?? []).forEach((d: DepartmentResult) => map.set(d.id, d));
        return map;
    }, [allData]);

    const columns: DataTableColumn<DepartmentResult>[] = [
        {
            key: 'code',
            header: 'Код',
            className: 'mono',
            render: (dept) => dept.code,
        },
        {
            key: 'name',
            header: 'Наименование',
            className: styles.nameCell,
            render: (dept) => dept.name,
        },
        {
            key: 'parent',
            header: 'Вышестоящее подразделение',
            render: (dept) => {
                const parent = dept.parentId ? departmentMap.get(dept.parentId) : null;
                return parent
                    ? `${parent.code} — ${parent.name}`
                    : dept.parentId
                      ? `#${dept.parentId}`
                      : '—';
            },
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (dept: DepartmentResult) => (
                          <div className={styles.actionsCell}>
                              <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                      setEditingDepartment(dept);
                                      setModalOpen(true);
                                  }}
                              >
                                  Изменить
                              </button>
                              <button
                                  type="button"
                                  className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                  onClick={() => handleDelete(dept)}
                              >
                                  Удалить
                              </button>
                          </div>
                      ),
                  },
              ]
            : []),
    ];

    const invalidateDepartments = () => {
        queryClient.invalidateQueries({ queryKey: ['departments'] });
    };

    const createMutation = useMutation({
        mutationFn: (payload: CreateDepartmentCommand) => createDepartment(payload),
        onSuccess: () => {
            toast.show({ title: 'Подразделение создано', variant: 'success' });
            invalidateDepartments();
            setModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при создании подразделения', variant: 'error' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: CreateDepartmentCommand }) =>
            updateDepartment(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Подразделение обновлено', variant: 'success' });
            invalidateDepartments();
            setEditingDepartment(null);
            setModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при обновлении подразделения', variant: 'error' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => deleteDepartment(id),
        onSuccess: () => {
            toast.show({ title: 'Подразделение удалено', variant: 'success' });
            invalidateDepartments();
        },
        onError: () => {
            toast.show({
                title: 'Не удалось удалить подразделение',
                message: 'Возможно, в нём числятся сотрудники или дочерние отделы',
                variant: 'error',
            });
        },
    });

    const departments = (data?.items ?? []).filter((dept: DepartmentResult) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return dept.name.toLowerCase().includes(q) || dept.code.toLowerCase().includes(q);
    });

    function handleSave(payload: CreateDepartmentCommand) {
        if (editingDepartment) {
            updateMutation.mutate({ id: editingDepartment.id, payload });
        } else {
            createMutation.mutate(payload);
        }
    }

    function handleDelete(dept: DepartmentResult) {
        if (window.confirm(`Удалить подразделение «${dept.name}» (${dept.code})?`)) {
            deleteMutation.mutate(dept.id);
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                    <Input
                        placeholder="Поиск по коду или названию..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditingDepartment(null);
                            setModalOpen(true);
                        }}
                    >
                        + Добавить подразделение
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={departments}
                rowKey={(dept) => dept.id}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка подразделений..."
                emptyText="Подразделения не найдены"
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

            <DepartmentFormModal
                key={editingDepartment ? `edit-${editingDepartment.id}` : `create-${modalOpen}`}
                open={modalOpen}
                department={editingDepartment}
                allDepartments={allData?.items ?? []}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setModalOpen(false);
                    setEditingDepartment(null);
                }}
                onSubmit={handleSave}
            />
        </div>
    );
}
