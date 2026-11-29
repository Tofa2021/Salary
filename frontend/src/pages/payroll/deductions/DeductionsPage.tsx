import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, DataTable, DataTableColumn, Input, useToast } from '../../../components/ui';
import { usePermission } from '../../../hooks/usePermission';
import { CreateDeductionRequest, DeductionResult, deductionsApi } from '../../../api/deductions';
import { formatDateRange } from '../../../utils/formatDateRange';
import {
    DEDUCTION_BASE_OPTIONS,
    DEDUCTION_TYPE_OPTIONS,
    DeductionFormData,
    DeductionFormModal,
} from './DeductionFormModal';
import styles from './DeductionsPage.module.css';

const TYPE_LABELS = Object.fromEntries(DEDUCTION_TYPE_OPTIONS.map((o) => [o.value, o.label]));
const BASE_LABELS = Object.fromEntries(DEDUCTION_BASE_OPTIONS.map((o) => [o.value, o.label]));

export function DeductionsPage() {
    const queryClient = useQueryClient();
    const toast = useToast();
    const { canEdit } = usePermission('/payrolls/deductions');

    const [employeeFilter, setEmployeeFilter] = useState('');
    const [page, setPage] = useState(0);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editing, setEditing] = useState<DeductionResult | null>(null);

    const parsedEmployeeId = Number(employeeFilter.trim());
    const hasValidEmployeeFilter =
        employeeFilter.trim() !== '' && !Number.isNaN(parsedEmployeeId) && parsedEmployeeId > 0;

    const {
        data: pageData,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ['deductions', hasValidEmployeeFilter ? parsedEmployeeId : 'all', page],
        queryFn: () =>
            hasValidEmployeeFilter
                ? deductionsApi.listByEmployee(parsedEmployeeId, { page, size: 20 })
                : deductionsApi.list({ page, size: 20 }),
    });
    const deductions = pageData?.items ?? [];

    const invalidate = () => queryClient.invalidateQueries({ queryKey: ['deductions'] });

    const createMutation = useMutation({
        mutationFn: (payload: CreateDeductionRequest) => deductionsApi.create(payload),
        onSuccess: () => {
            toast.show({ title: 'Удержание создано', variant: 'success' });
            invalidate();
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось создать удержание', variant: 'error' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }: { id: number; payload: DeductionFormData }) => {
            await deductionsApi.changeValue(id, {
                type: payload.type,
                description: payload.description,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount,
                currency: payload.currency,
                base: payload.base,
            });
            return deductionsApi.changePeriod(id, { validPeriod: payload.validPeriod });
        },
        onSuccess: () => {
            toast.show({ title: 'Удержание обновлено', variant: 'success' });
            invalidate();
            setEditing(null);
            setFormModalOpen(false);
        },
        onError: () => toast.show({ title: 'Не удалось обновить удержание', variant: 'error' }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => deductionsApi.remove(id),
        onSuccess: () => {
            toast.show({ title: 'Удержание удалено', variant: 'success' });
            invalidate();
        },
        onError: () => toast.show({ title: 'Не удалось удалить удержание', variant: 'error' }),
    });

    const columns: DataTableColumn<DeductionResult>[] = [
        { key: 'employeeId', header: 'Сотрудник', render: (d) => `#${d.employeeId}` },
        { key: 'type', header: 'Вид', render: (d) => TYPE_LABELS[d.type] ?? d.type },
        { key: 'description', header: 'Описание', render: (d) => d.description },
        {
            key: 'value',
            header: 'Размер',
            render: (d) =>
                d.percentage != null
                    ? `${d.percentage}%`
                    : d.fixedAmount != null
                      ? `${d.fixedAmount} ${d.currency ?? 'BYN'}`
                      : '—',
        },
        {
            key: 'base',
            header: 'База',
            render: (d) => (d.base ? (BASE_LABELS[d.base] ?? d.base) : '—'),
        },
        { key: 'period', header: 'Период', render: (d) => formatDateRange(d.validPeriod) },
        ...(canEdit
            ? [
                  {
                      key: 'actions',
                      header: 'Действия',
                      align: 'right' as const,
                      render: (d: DeductionResult) => (
                          <div className={styles.actionsCell}>
                              <button
                                  type="button"
                                  className={styles.actionBtn}
                                  onClick={() => {
                                      setEditing(d);
                                      setFormModalOpen(true);
                                  }}
                              >
                                  Изменить
                              </button>
                              <button
                                  type="button"
                                  className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                                  onClick={() => {
                                      if (window.confirm(`Удалить удержание «${d.description}»?`))
                                          deleteMutation.mutate(d.id);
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
                    <h2 className={styles.title}>Удержания</h2>
                    <Input
                        type="number"
                        min="1"
                        placeholder="ID сотрудника..."
                        value={employeeFilter}
                        onChange={(e) => {
                            setEmployeeFilter(e.target.value);
                            setPage(0);
                        }}
                    />
                </div>
                {canEdit && (
                    <Button
                        onClick={() => {
                            setEditing(null);
                            setFormModalOpen(true);
                        }}
                    >
                        + Новое удержание
                    </Button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={deductions}
                rowKey={(d) => d.id}
                minWidth={850}
                isLoading={isLoading}
                isError={isError}
                loadingText="Загрузка удержаний..."
                emptyText="Удержаний пока нет"
            />

            <DeductionFormModal
                key={editing ? `edit-${editing.id}` : `create-${formModalOpen}`}
                open={formModalOpen}
                deduction={editing}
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
