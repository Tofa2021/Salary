import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    CreateDeductionRequest,
    DeductionBase,
    DeductionResult,
    DeductionType,
} from '../../../api/deductions';
import { DateRange } from '../../../types/date-range';
import styles from './DeductionsPage.module.css';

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
    employeeId: number;
    type: DeductionType;
    description: string;
    percentage: number | null;
    fixedAmount: number | null;
    currency: string | null;
    base: DeductionBase | null;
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
    const [employeeId, setEmployeeId] = useState(
        deduction?.employeeId != null ? String(deduction.employeeId) : ''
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
    const [validStart, setValidStart] = useState(deduction?.validPeriod?.from ?? '');
    const [validEnd, setValidEnd] = useState(deduction?.validPeriod?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        const empId = Number(employeeId);
        if (!employeeId.trim() || Number.isNaN(empId) || empId <= 0) {
            next.employeeId = 'Укажите ID сотрудника';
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
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const isPercentage = calcMode === 'PERCENTAGE';
        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const payload: DeductionFormData = {
            employeeId: Number(employeeId),
            type,
            description: description.trim(),
            percentage: isPercentage ? Number(percentage) : null,
            fixedAmount: !isPercentage ? Number(fixedAmount) : null,
            currency: !isPercentage ? currency.trim().toUpperCase() || 'BYN' : null,
            base: isPercentage ? base : null,
            validPeriod,
        };

        if (isEdit && deduction) onUpdate(deduction.id, payload);
        else onCreate(payload);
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
                    <FormField label="ID сотрудника" required error={errors.employeeId}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                min="1"
                                value={employeeId}
                                onChange={(e) => setEmployeeId(e.target.value)}
                                invalid={Boolean(errors.employeeId)}
                                disabled={loading || isEdit}
                            />
                        )}
                    </FormField>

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

                    <FormField label="Действует по">
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={validEnd}
                                min={validStart || undefined}
                                onChange={(e) => setValidEnd(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
