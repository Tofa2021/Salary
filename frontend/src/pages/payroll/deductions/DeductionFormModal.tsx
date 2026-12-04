import { FormEvent, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    CreateDeductionRequest,
    DeductionBase,
    DeductionResult,
    DeductionType,
} from '../../../api/deductions';
import { employeesApi } from '../../../api/employees';
import { contractsApi } from '../../../api/contracts';
import { DateRange } from '../../../types/date-range';
import styles from './DeductionsPage.module.css';
import { formatDate } from '../../../utils/formatDate';

export const DEDUCTION_TYPE_OPTIONS: { value: DeductionType; label: string }[] = [
    { value: 'ALIMONY', label: 'Алименты' },
    { value: 'UNION', label: 'Профсоюзные взносы' },
    { value: 'COURT', label: 'Исполнительный лист' },
    { value: 'INSURANCE', label: 'Добровольное страхование' },
    { value: 'CHARITY', label: 'Благотворительность' },
];

export const DEDUCTION_BASE_OPTIONS: { value: DeductionBase; label: string }[] = [
    { value: 'GROSS_MINUS_TAX', label: 'После налогов (Gross − налоги)' },
    { value: 'GROSS', label: 'От начисленной суммы (Gross)' },
];

const CALC_MODE_OPTIONS = [
    { value: 'PERCENTAGE', label: 'Процент' },
    { value: 'FIXED', label: 'Фиксированная сумма' },
];

export interface DeductionFormData {
    contractId: number;
    type: DeductionType;
    description: string;
    percentage: number | null;
    fixedAmount: { amount: number; currency: string } | null;
    deductionBase: DeductionBase | null;
    validPeriod: DateRange;
}

interface Props {
    open: boolean;
    deduction: DeductionResult | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateDeductionRequest) => void;
    onUpdate: (id: number, data: DeductionFormData) => void;
}

export function DeductionFormModal({
    open,
    deduction,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: Props) {
    const isEdit = Boolean(deduction);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [contractId, setContractId] = useState(
        deduction?.contractId != null ? String(deduction.contractId) : ''
    );
    const [type, setType] = useState<DeductionType>(deduction?.type ?? 'ALIMONY');
    const [description, setDescription] = useState(deduction?.description ?? '');
    const [calcMode, setCalcMode] = useState<'PERCENTAGE' | 'FIXED'>(
        deduction?.fixedAmount != null ? 'FIXED' : 'PERCENTAGE'
    );
    const [percentage, setPercentage] = useState(
        deduction?.percentage != null ? String(deduction.percentage) : ''
    );
    const [fixedAmount, setFixedAmount] = useState(
        deduction?.fixedAmount != null ? String(deduction.fixedAmount) : ''
    );
    const [currency, setCurrency] = useState(deduction?.currency ?? 'BYN');
    const [base, setBase] = useState<DeductionBase>(deduction?.base ?? 'GROSS_MINUS_TAX');
    const [validStart, setValidStart] = useState(deduction?.from ?? '');
    const [validEnd, setValidEnd] = useState(deduction?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const { data: employees = [], isLoading: employeesLoading } = useQuery({
        queryKey: ['employees', 'for-deductions'],
        queryFn: async () => (await employeesApi.list({ page: 0, size: 200 })).items ?? [],
        enabled: open && !isEdit,
    });

    const parsedEmployeeId = selectedEmployeeId ? Number(selectedEmployeeId) : null;

    const { data: contracts = [], isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', parsedEmployeeId],
        queryFn: () => contractsApi.listByEmployee(parsedEmployeeId!),
        enabled: open && !isEdit && parsedEmployeeId != null && parsedEmployeeId > 0,
    });

    const employeeOptions = useMemo(() => {
        return employees.map((emp) => {
            const fio = [emp.surname, emp.name, emp.middleName].filter(Boolean).join(' ').trim();
            const labelBase = fio || 'Сотрудник';
            const tab = emp.personnelNumber ? ` · таб. № ${emp.personnelNumber}` : '';
            return { value: String(emp.id), label: `${labelBase}${tab}` };
        });
    }, [employees]);

    const contractOptions = useMemo(() => {
        return contracts.map((c) => {
            const num = c.contractNumber ? `Договор № ${c.contractNumber}` : 'Договор без номера';
            const start = c.startDate ? ` · с ${formatDate(c.startDate)}` : '';
            const status = c.active ? '' : ' · неактивен';
            return { value: String(c.id), label: `${num}${start}${status}` };
        });
    }, [contracts]);

    function validate(): boolean {
        const next: Record<string, string> = {};
        const cid = Number(contractId);
        if (!contractId.trim() || Number.isNaN(cid) || cid <= 0) {
            next.contractId = 'Выберите трудовой договор';
        }
        if (!description.trim()) {
            next.description = 'Укажите описание удержания';
        }
        if (calcMode === 'PERCENTAGE') {
            const p = Number(percentage);
            if (!percentage.trim() || Number.isNaN(p) || p <= 0 || p > 100) {
                next.percentage = 'Укажите процент от 0.01 до 100';
            }
        } else {
            const a = Number(fixedAmount);
            if (!fixedAmount.trim() || Number.isNaN(a) || a <= 0) {
                next.fixedAmount = 'Укажите сумму больше 0';
            }
            if (!currency.trim()) {
                next.currency = 'Укажите валюту';
            }
        }
        if (!validStart) {
            next.validStart = 'Укажите начало периода';
        }
        if (validStart && validEnd && validEnd < validStart) {
            next.validEnd = 'Дата окончания не может быть раньше начала';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const isPercentage = calcMode === 'PERCENTAGE';
        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const curr = currency.trim().toUpperCase() || 'BYN';

        const payload: DeductionFormData = {
            contractId: Number(contractId),
            type,
            description: description.trim(),
            percentage: isPercentage ? Number(percentage) : null,
            fixedAmount: !isPercentage ? { amount: Number(fixedAmount), currency: curr } : null,
            deductionBase: isPercentage ? base : null,
            validPeriod,
        };

        if (isEdit && deduction) onUpdate(deduction.id, payload);
        else
            onCreate({
                contractId: payload.contractId,
                type: payload.type,
                description: payload.description,
                percentage: payload.percentage,
                fixedAmount: payload.fixedAmount?.amount ?? null,
                deductionBase: payload.deductionBase,
                validPeriodStart: payload.validPeriod.from,
                validPeriodEnd: payload.validPeriod.to,
            });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title={isEdit ? 'Изменить удержание' : 'Новое удержание'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="deduction-form"
                        loading={loading}
                        disabled={loading}
                    >
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form
                id="deduction-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    {!isEdit && (
                        <>
                            <FormField label="Сотрудник">
                                {(p) =>
                                    employeeOptions.length > 0 ? (
                                        <Select
                                            {...p}
                                            value={selectedEmployeeId}
                                            onChange={(e) => {
                                                setSelectedEmployeeId(e.target.value);
                                                setContractId('');
                                            }}
                                            options={[
                                                {
                                                    value: '',
                                                    label: employeesLoading
                                                        ? 'Загрузка сотрудников...'
                                                        : 'Выберите сотрудника',
                                                },
                                                ...employeeOptions,
                                            ]}
                                            disabled={loading || employeesLoading}
                                        />
                                    ) : (
                                        <Input
                                            {...p}
                                            type="number"
                                            min="1"
                                            placeholder="ID сотрудника"
                                            value={selectedEmployeeId}
                                            onChange={(e) => {
                                                setSelectedEmployeeId(e.target.value);
                                                setContractId('');
                                            }}
                                            disabled={loading}
                                        />
                                    )
                                }
                            </FormField>

                            <FormField label="Трудовой договор" required error={errors.contractId}>
                                {(p) =>
                                    contractOptions.length > 0 ? (
                                        <Select
                                            {...p}
                                            value={contractId}
                                            onChange={(e) => setContractId(e.target.value)}
                                            options={[
                                                {
                                                    value: '',
                                                    label: contractsLoading
                                                        ? 'Загрузка договоров...'
                                                        : 'Выберите договор',
                                                },
                                                ...contractOptions,
                                            ]}
                                            invalid={Boolean(errors.contractId)}
                                            disabled={loading || contractsLoading}
                                        />
                                    ) : (
                                        <Input
                                            {...p}
                                            type="number"
                                            min="1"
                                            placeholder={
                                                contractsLoading
                                                    ? 'Загрузка договоров...'
                                                    : parsedEmployeeId
                                                      ? 'У сотрудника нет договоров (или введите ID)'
                                                      : 'Выберите сотрудника или введите ID договора'
                                            }
                                            value={contractId}
                                            onChange={(e) => setContractId(e.target.value)}
                                            invalid={Boolean(errors.contractId)}
                                            disabled={loading || contractsLoading}
                                        />
                                    )
                                }
                            </FormField>
                        </>
                    )}

                    <FormField label="Вид удержания" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={type}
                                onChange={(e) => setType(e.target.value as DeductionType)}
                                options={DEDUCTION_TYPE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Описание" required error={errors.description}>
                        {(p) => (
                            <Input
                                {...p}
                                placeholder="Например: Алименты по исполнительному листу"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                invalid={Boolean(errors.description)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Способ расчёта" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={calcMode}
                                onChange={(e) =>
                                    setCalcMode(e.target.value as 'PERCENTAGE' | 'FIXED')
                                }
                                options={CALC_MODE_OPTIONS}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    {calcMode === 'PERCENTAGE' ? (
                        <>
                            <FormField label="Процент, %" required error={errors.percentage}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={percentage}
                                        onChange={(e) => setPercentage(e.target.value)}
                                        invalid={Boolean(errors.percentage)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                            <FormField label="База расчёта" required>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={base}
                                        onChange={(e) => setBase(e.target.value as DeductionBase)}
                                        options={DEDUCTION_BASE_OPTIONS}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                        </>
                    ) : (
                        <>
                            <FormField label="Сумма" required error={errors.fixedAmount}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={fixedAmount}
                                        onChange={(e) => setFixedAmount(e.target.value)}
                                        invalid={Boolean(errors.fixedAmount)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                            <FormField label="Валюта" required error={errors.currency}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        value={currency}
                                        onChange={(e) => setCurrency(e.target.value)}
                                        invalid={Boolean(errors.currency)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>
                        </>
                    )}

                    <FormField label="Действует с" required error={errors.validStart}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validStart}
                                onChange={(e) => setValidStart(e.target.value)}
                                invalid={Boolean(errors.validStart)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField
                        label="Действует по"
                        error={errors.validEnd}
                        hint="Оставьте пустым, если удержание бессрочное"
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validEnd}
                                min={validStart || undefined}
                                onChange={(e) => setValidEnd(e.target.value)}
                                invalid={Boolean(errors.validEnd)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
