import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Select, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import {
    CreateEmployerContributionRequest,
    EmployerContributionResult,
    employerContributionsApi,
    extractContributionPeriod,
} from '../../../api/employer-contributions';
import {
    EMPLOYER_CONTRIBUTION_OPTIONS,
    EmployerContributionFormData,
    EmployerContributionFormModal,
} from './EmployerContributionFormModal';
import styles from './EmployerContributionsPage.module.css';
import { formatDateRange } from '../../../utils/formatDate';

const CODE_LABELS: Record<string, string> = {
    FSZN_EMPLOYER: 'ФСЗН работодателя',
    BELGOSSTRAKH: 'Белгосстрах',
};

const FILTER_OPTIONS = [{ value: '', label: 'Все виды взносов' }, ...EMPLOYER_CONTRIBUTION_OPTIONS];

export function EmployerContributionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/employer-contributions');

    const [codeFilter, setCodeFilter] = useState('');
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<EmployerContributionResult | null>(null);

    const {
        data: contributionsList = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['employer-contributions', 'list'],
        queryFn: async () =>
            (await employerContributionsApi.list({ page: 0, size: 50 })).items ?? [],
    });

    const filteredContributions = useMemo(() => {
        if (!codeFilter) return contributionsList;
        return contributionsList.filter((item) => item.code === codeFilter);
    }, [contributionsList, codeFilter]);

    const hasActiveFilters = Boolean(codeFilter);

    const invalidate = () =>
        queryClient.invalidateQueries({ queryKey: ['employer-contributions'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateEmployerContributionRequest) =>
            employerContributionsApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Взнос создан', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать взнос', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({
            id,
            payload,
        }: {
            id: number;
            payload: EmployerContributionFormData;
        }) => {
            await employerContributionsApi.changeRate(id, { rate: payload.rate });
            return employerContributionsApi.changePeriod(id, {
                validPeriodStart: payload.validFrom,
                validPeriodEnd: payload.validTo,
            });
        },
        onSuccess: () => {
            toast.show({ title: 'Взнос обновлён', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось обновить взнос', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => employerContributionsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Взнос удалён', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить взнос', variant: 'error' }),
    });

    const columns: DataTableColumn<EmployerContributionResult>[] = [
        {
            key: 'code',
            header: 'Вид взноса',
            render: (r) => CODE_LABELS[r.code] ?? r.code,
        },
        {
            key: 'rate',
            header: 'Ставка',
            render: (r) => `${r.rate}%`,
        },
        {
            key: 'period',
            header: 'Период',
            render: (r) => formatDateRange(extractContributionPeriod(r)),
        },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (r: EmployerContributionResult) => (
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
                                              `Удалить взнос «${CODE_LABELS[r.code] ?? r.code}»?`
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
                    <div className={styles.filterSelectWrap}>
                        <Select
                            value={codeFilter}
                            onChange={(e) => setCodeFilter(e.target.value)}
                            options={FILTER_OPTIONS}
                            aria-label="Вид взноса"
                        />
                    </div>

                    {hasActiveFilters && (
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setCodeFilter('');
                            }}
                        >
                            Сбросить
                        </Button>
                    )}
                </div>

                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новый взнос
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filteredContributions}
                rowKey={(r) => r.id}
                minWidth={650}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка взносов..."
                emptyText={
                    hasActiveFilters
                        ? 'По заданному фильтру взносы не найдены'
                        : 'Взносов работодателя пока нет'
                }
            />

            <EmployerContributionFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                contribution={editing}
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
