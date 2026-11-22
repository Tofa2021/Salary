import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import {
    CreateTariffRateCommand,
    TariffRateResult,
    tariffRatesApi,
} from '../../../api/tariff-rates';
import { positionsApi } from '../../../api/positions';
import { formatDateRange } from '../../../utils/formatDateRange';
import { TariffRateFormModal } from './TariffRateFormModal';
import styles from './TariffRatesPage.module.css';

export function TariffRatesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/tariff-rates');

    const [selectedPositionId, setSelectedPositionId] = useState<string>('');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<TariffRateResult | null>(null);

    const { data: positionsData } = useQuery({
        queryKey: ['positions', 'all'],
        queryFn: () => positionsApi.list({ page: 0, size: 500 }),
    });
    const positions = positionsData?.content ?? [];

    const posIdNum = Number(selectedPositionId);
    const hasPosition = selectedPositionId !== '' && !Number.isNaN(posIdNum) && posIdNum > 0;

    const {
        data: pageData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['tariff-rates', posIdNum, page],
        queryFn: () => tariffRatesApi.listByPosition(posIdNum, { page, size: 20 }),
        enabled: hasPosition,
    });
    const rates = pageData?.items ?? [];

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['tariff-rates'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateTariffRateCommand) => tariffRatesApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Ставка создана', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать ставку', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: CreateTariffRateCommand }) => {
            await tariffRatesApi.changeAmount(id, {
                amount: payload.amount,
                currency: payload.currency,
            });
            return tariffRatesApi.changePeriod(id, { validPeriod: payload.validPeriod });
        },
        onSuccess: () => {
            toast.show({ title: 'Ставка обновлена', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось обновить ставку', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => tariffRatesApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Ставка удалена', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить ставку', variant: 'error' }),
    });

    const positionMap = useMemo(() => {
        const m = new Map<number, string>();
        positions.forEach((p) => m.set(p.id, p.name));
        return m;
    }, [positions]);

    const columns: DataTableColumn<TariffRateResult>[] = [
        {
            key: 'position',
            header: 'Должность',
            render: (r) => positionMap.get(r.positionId) ?? `Должность #${r.positionId}`,
        },
        {
            key: 'amount',
            header: 'Сумма',
            render: (r) => `${r.amount} ${r.currency}`,
        },
        { key: 'type', header: 'Тип', render: (r) => r.type },
        { key: 'period', header: 'Период', render: (r) => formatDateRange(r.validPeriod) },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (r: TariffRateResult) => (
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
                                      if (window.confirm('Удалить ставку?'))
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
                            value={selectedPositionId}
                            onChange={(e) => setSelectedPositionId(e.target.value)}
                            aria-label="Должность"
                        >
                            <option value="">Выберите должность...</option>
                            {positions.map((pos) => (
                                <option key={pos.id} value={pos.id}>
                                    {pos.name}
                                </option>
                            ))}
                        </Select>
                    </div>
                </div>
                {canEdit && hasPosition && (
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новая ставка
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={rates}
                rowKey={(r) => r.id}
                minWidth={700}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка ставок..."
                emptyText={hasPosition ? 'Ставок нет' : 'Выберите должность'}
            />

            <TariffRateFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                rate={editing}
                positions={positions}
                defaultPositionId={hasPosition ? posIdNum : null}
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
