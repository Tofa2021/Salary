import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../components/ui';
import { usePermission } from '../../hooks/usePermission';
import { PositionCommand, PositionResult, positionsApi } from '../../api/positions';
import { PositionFormModal } from './PositionFormModal';
import styles from './PositionsPage.module.css';

const PAGE_SIZE = 20;

export function PositionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/positions');

    const [page, setPage] = useState(0);
    const [search, setSearch] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingPosition, setEditingPosition] = useState<PositionResult | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['positions', 'list-page'],
        queryFn: () => positionsApi.list({ page: 0, size: 1000 }),
    });

    const positions = data?.content ?? [];

    const filteredPositions = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return positions;
        return positions.filter((pos: PositionResult) => pos.name.toLowerCase().includes(q));
    }, [positions, search]);

    const totalPages = Math.max(1, Math.ceil(filteredPositions.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const pagedPositions = filteredPositions.slice(
        safePage * PAGE_SIZE,
        safePage * PAGE_SIZE + PAGE_SIZE
    );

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
                <div className={styles.controls}>
                    <div className={styles.searchBox}>
                        <Input
                            placeholder="Поиск по названию..."
                            aria-label="Поиск по названию должности"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(0);
                            }}
                        />
                    </div>{' '}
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
                data={pagedPositions}
                rowKey={(pos) => pos.id}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка должностей..."
                emptyText={search.trim() ? 'Должности не найдены' : 'Должностей пока нет'}
                pagination={
                    filteredPositions.length > PAGE_SIZE
                        ? {
                              page: safePage,
                              totalPages,
                              totalElements: filteredPositions.length,
                              first: safePage === 0,
                              last: safePage >= totalPages - 1,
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
