import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { PositionCommand, PositionResult, positionsApi } from '../../api/positions';
import { PositionFormModal } from './PositionFormModal';
import styles from './PositionsPage.module.css';

export function PositionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/positions');

    const [page, setPage] = useState(0);
    const pageSize = 20;
    const [search, setSearch] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingPosition, setEditingPosition] = useState<PositionResult | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['positions', page, pageSize],
        queryFn: () => positionsApi.list({ page, size: pageSize }),
    });

    const columns: DataTableColumn<PositionResult>[] = [
        {
            key: 'name',
            header: 'Наименование',
            className: styles.nameCell,
            render: (pos) => pos.name,
        },
        {
            key: 'tariffCategory',
            header: 'Разряд',
            className: 'mono',
            render: (pos) => pos.tariffCategory,
        },
        {
            key: 'tariffCoefficient',
            header: 'Тарифный коэфф.',
            className: 'mono',
            render: (pos) => pos.tariffCoefficient,
        },
        {
            key: 'qualificationRequirements',
            header: 'Квалификационные требования',
            className: styles.reqCell,
            render: (pos) => pos.qualificationRequirements || '—',
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (pos: PositionResult) => (
                          <div className={styles.actionsCell}>
                              <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                      setEditingPosition(pos);
                                      setModalOpen(true);
                                  }}
                              >
                                  Изменить
                              </button>
                              <button
                                  type="button"
                                  className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                  onClick={() => handleDelete(pos)}
                              >
                                  Удалить
                              </button>
                          </div>
                      ),
                  },
              ]
            : []),
    ];

    const invalidatePositions = () => {
        queryClient.invalidateQueries({ queryKey: ['positions'] });
    };

    const createMutation = useMutation({
        mutationFn: (payload: PositionCommand) => positionsApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Должность добавлена', variant: 'success' });
            invalidatePositions();
            setModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при создании должности', variant: 'error' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: PositionCommand }) =>
            positionsApi.update(id, payload),
        onSuccess: () => {
            toast.show({ title: 'Должность обновлена', variant: 'success' });
            invalidatePositions();
            setEditingPosition(null);
            setModalOpen(false);
        },
        onError: () => {
            toast.show({ title: 'Ошибка при обновлении должности', variant: 'error' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => positionsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Должность удалена', variant: 'success' });
            invalidatePositions();
        },
        onError: () => {
            toast.show({
                title: 'Не удалось удалить должность',
                message: 'Возможно, она назначена действующим сотрудникам',
                variant: 'error',
            });
        },
    });

    const positions = (data?.content ?? []).filter((pos: PositionResult) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
            pos.name.toLowerCase().includes(q) ||
            pos.qualificationRequirements.toLowerCase().includes(q)
        );
    });

    function handleSave(payload: PositionCommand) {
        if (editingPosition) {
            updateMutation.mutate({ id: editingPosition.id, payload });
        } else {
            createMutation.mutate(payload);
        }
    }

    function handleDelete(pos: PositionResult) {
        if (window.confirm(`Удалить должность «${pos.name}»?`)) {
            deleteMutation.mutate(pos.id);
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                    <Input
                        placeholder="Поиск по названию или требованиям..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditingPosition(null);
                            setModalOpen(true);
                        }}
                    >
                        + Добавить должность
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={positions}
                rowKey={(pos) => pos.id}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка должностей..."
                emptyText="Должности не найдены"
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

            <PositionFormModal
                key={editingPosition ? `edit-${editingPosition.id}` : `create-${modalOpen}`}
                open={modalOpen}
                position={editingPosition}
                loading={createMutation.isPending || updateMutation.isPending}
                onClose={() => {
                    setModalOpen(false);
                    setEditingPosition(null);
                }}
                onSubmit={handleSave}
            />
        </div>
    );
}
