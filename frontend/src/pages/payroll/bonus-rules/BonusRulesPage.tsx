import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { BonusRuleResult, bonusRulesApi, CreateBonusRuleRequest } from '../../../api/bonus-rules';
import { formatDateRange } from '../../../utils/formatDateRange';
import {
    BONUS_PERIODICITY_OPTIONS,
    BONUS_TYPE_OPTIONS,
    BonusRuleFormData,
    BonusRuleFormModal,
} from './BonusRuleFormModal';
import styles from './BonusRulesPage.module.css';
import { PositionResult, positionsApi } from '../../../api/positions';

const TYPE_LABELS = Object.fromEntries(BONUS_TYPE_OPTIONS.map((o) => [o.value, o.label]));
const PERIODICITY_LABELS = Object.fromEntries(
    BONUS_PERIODICITY_OPTIONS.map((o) => [o.value, o.label])
);

function formatBonusValue(r: BonusRuleResult): string {
    switch (r.type) {
        case 'PERCENT_BASE':
        case 'FIXED':
            return r.fixedAmount != null ? `${r.fixedAmount} ${r.currency ?? 'BYN'}` : '—';
        case 'PER_UNIT':
        case 'PERCENT_SALES':
            return r.ratePerUnit != null ? String(r.ratePerUnit) : '—';
        default:
            return '—';
    }
}

export function BonusRulesPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/bonus-rules');

    const [page] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<BonusRuleResult | null>(null);

    const {
        data: pageData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['bonus-rules', page],
        queryFn: () => bonusRulesApi.list({ page, size: 20 }),
    });
    const rules = pageData?.items ?? [];

    const { data: positions = [] } = useQuery({
        queryKey: ['positions', 'for-bonus-rules'],
        queryFn: async () => (await positionsApi.list({ page: 0, size: 200 })).content ?? [],
    });
    const positionMap = useMemo(() => {
        return new Map<number, string>(positions.map((pos: PositionResult) => [pos.id, pos.name]));
    }, [positions]);

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['bonus-rules'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateBonusRuleRequest) => bonusRulesApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Правило премии создано', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать правило премии', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: BonusRuleFormData }) => {
            await bonusRulesApi.changeValue(id, {
                type: payload.type,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount,
                ratePerUnit: payload.ratePerUnit,
            });
            await bonusRulesApi.changeBinding(id, {
                positionId: payload.positionId,
                contractId: payload.contractId,
            });
            return bonusRulesApi.changePeriod(id, { validPeriod: payload.validPeriod });
        },
        onSuccess: () => {
            toast.show({ title: 'Правило премии обновлено', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () =>
            toast.show({ title: 'Не удалось обновить правило премии', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => bonusRulesApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Правило премии удалено', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить правило премии', variant: 'error' }),
    });

    const columns: DataTableColumn<BonusRuleResult>[] = [
        { key: 'name', header: 'Название', render: (r) => r.name },
        {
            key: 'type',
            header: 'Способ расчёта',
            render: (r) => TYPE_LABELS[r.type] ?? r.type,
        },
        {
            key: 'value',
            header: 'Размер',
            render: (r) => formatBonusValue(r),
        },
        {
            key: 'periodicity',
            header: 'Периодичность',
            render: (r) => PERIODICITY_LABELS[r.periodicity] ?? r.periodicity,
        },
        {
            key: 'target',
            header: 'Назначение',
            render: (r) => {
                if (r.contractId != null) {
                    return `Договор #${r.contractId}`;
                }
                if (r.positionId != null) {
                    const posName = positionMap.get(r.positionId);
                    return posName ? `${posName} (#${r.positionId})` : `Должность #${r.positionId}`;
                }
                return '—';
            },
        },
        {
            key: 'period',
            header: 'Период',
            render: (r) => formatDateRange({ from: r.from ?? '', to: r.to }),
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (r: BonusRuleResult) => (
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
                                      if (window.confirm(`Удалить правило «${r.name}»?`))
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
                    <h2 className={styles.title}>Правила премирования</h2>
                </div>
                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новое правило
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={rules}
                rowKey={(r) => r.id}
                minWidth={900}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка правил..."
                emptyText="Правил премирования пока нет"
            />

            <BonusRuleFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                rule={editing}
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
