import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import {
    CreateStatutoryRateRequest,
    StatutoryRateResult,
    statutoryRatesApi,
} from '../../../api/statutory-rates';
import { formatDateRange } from '../../../utils/formatDateRange';
import {
    STATUTORY_RATE_OPTIONS,
    StatutoryRateFormData,
    StatutoryRateFormModal,
} from './StatutoryRateFormModal';
import styles from './StatutoryRatesPage.module.css';
import { percentage } from '../../../types/percentage';

const CODE_LABELS: Record<string, string> = {
    INCOME_TAX: 'Подоходный налог (INCOME_TAX)',
    SOCIAL_EMPLOYEE: 'Взнос в ФСЗН с работника (SOCIAL_EMPLOYEE)',
};

export function StatutoryRatesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/statutory-rates');

    const [selectedCode, setSelectedCode] = useState<string>('INCOME_TAX');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<StatutoryRateResult | null>(null);

    const {
        data: pageData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['statutory-rates', selectedCode, page],
        queryFn: () => statutoryRatesApi.list(selectedCode, { page, size: 20 }),
    });
    const rates = pageData?.items ?? [];

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['statutory-rates'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateStatutoryRateRequest) => statutoryRatesApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Ставка создана', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать ставку', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: StatutoryRateFormData }) => {
            await statutoryRatesApi.changeRate(id, {
                rate: payload.rate,
                threshold: payload.threshold,
                currency: payload.threshold != null ? payload.currency : null,
            });
            return statutoryRatesApi.changePeriod(id, { validPeriod: payload.validPeriod });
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
        mutationFn: (id: number) => statutoryRatesApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Ставка удалена', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить ставку', variant: 'error' }),
    });

    const columns: DataTableColumn<StatutoryRateResult>[] = [
        {
            key: 'code',
            header: 'Вид ставки',
            render: (r) => CODE_LABELS[r.code] ?? r.code,
        },
        {
            key: 'rate',
            header: 'Ставка',
            render: (r) => `${r.rate}%`,
        },
        {
            key: 'threshold',
            header: 'Порог',
            render: (r) => (r.threshold != null ? `${r.threshold} ${r.currency ?? 'BYN'}` : '—'),
        },
        {
            key: 'period',
            header: 'Период',
            render: (r) => formatDateRange(r.validPeriod),
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (r: StatutoryRateResult) => (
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
                                      if (
                                          window.confirm(
                                              `Удалить ставку «${CODE_LABELS[r.code] ?? r.code}»?`
                                          )
                                      )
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
                    <h2 className={styles.title}>Обязательные ставки и налоги</h2>
                    <Select
                        value={selectedCode}
                        onChange={(e) => {
                            setSelectedCode(e.target.value);
                            setPage(0);
                        }}
                        options={STATUTORY_RATE_OPTIONS}
                    />
                </div>
                {canEdit && (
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
                minWidth={750}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка ставок..."
                emptyText="Ставок по выбранному коду пока нет"
            />

            <StatutoryRateFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                rateItem={editing}
                defaultCode={selectedCode}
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
