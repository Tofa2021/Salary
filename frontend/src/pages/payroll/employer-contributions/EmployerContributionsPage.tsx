import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Button,
    DataTable,
    DataTableColumn,
    Input,
    Select,
    useToast,
} from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import {
    CreateEmployerContributionRequest,
    EmployerContributionResult,
    employerContributionsApi,
    extractContributionPeriod,
} from '../../../api/employer-contributions';
import { formatDateRange } from '../../../utils/formatDateRange';
import {
    EMPLOYER_CONTRIBUTION_OPTIONS,
    EmployerContributionFormData,
    EmployerContributionFormModal,
} from './EmployerContributionFormModal';
import styles from './EmployerContributionsPage.module.css';

const CODE_LABELS: Record<string, string> = {
    FSZN_EMPLOYER: 'ФСЗН работодателя (FSZN_EMPLOYER)',
    BELGOSSTRAKH: 'Белгосстрах (BELGOSSTRAKH)',
};

const FILTER_OPTIONS = [{ value: '', label: 'Все виды взносов' }, ...EMPLOYER_CONTRIBUTION_OPTIONS];

export function EmployerContributionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/employer-contributions');

    const [codeFilter, setCodeFilter] = useState('');
    const [activeDate, setActiveDate] = useState('');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<EmployerContributionResult | null>(null);

    const {
        data: contributionsList = [],
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['employer-contributions', activeDate || 'all', page],
        queryFn: async () => {
            if (activeDate) {
                return employerContributionsApi.listActiveOnDate(activeDate);
            }
            const res = await employerContributionsApi.list({ page, size: 50 });
            return res.items ?? [];
        },
    });

    const filteredContributions = useMemo(() => {
        if (!codeFilter) return contributionsList;
        return contributionsList.filter((item) => item.code === codeFilter);
    }, [contributionsList, codeFilter]);

    const hasActiveFilters = Boolean(codeFilter || activeDate);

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
                    <h2 className={styles.title}>Взносы работодателя</h2>

                    <Select
                        value={codeFilter}
                        onChange={(e) => {
                            setCodeFilter(e.target.value);
                            setPage(0);
                        }}
                        options={FILTER_OPTIONS}
                    />

                    <Input
                        type="date"
                        aria-label="Действующие на дату"
                        title="Показать действующие на дату"
                        value={activeDate}
                        onChange={(e) => {
                            setActiveDate(e.target.value);
                            setPage(0);
                        }}
                    />

                    {hasActiveFilters && (
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setCodeFilter('');
                                setActiveDate('');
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
                        ? 'По заданным фильтрам взносов не найдено'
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
