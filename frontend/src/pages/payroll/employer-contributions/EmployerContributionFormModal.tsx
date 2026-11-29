import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../../components/ui';
import {
    CreateEmployerContributionRequest,
    EmployerContributionResult,
} from '../../../api/employer-contributions';
import { DateRange } from '../../../types/date-range';
import styles from './EmployerContributionsPage.module.css';

export const EMPLOYER_CONTRIBUTION_OPTIONS = [
    { value: 'FSZN_EMPLOYER', label: 'ФСЗН работодателя (FSZN_EMPLOYER — 34%)' },
    { value: 'BELGOSSTRAKH', label: 'Белгосстрах (BELGOSSTRAKH — 0.6%)' },
];

export interface EmployerContributionFormData {
    code: string;
    rate: number;
    validPeriod: DateRange;
}

interface Props {
    open: boolean;
    contribution: EmployerContributionResult | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateEmployerContributionRequest) => void;
    onUpdate: (id: number, data: EmployerContributionFormData) => void;
}

export function EmployerContributionFormModal({
    open,
    contribution,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: Props) {
    const isEdit = Boolean(contribution);
    const [code, setCode] = useState(contribution?.code ?? 'FSZN_EMPLOYER');
    const [rate, setRate] = useState(contribution?.rate != null ? String(contribution.rate) : '');
    const [validStart, setValidStart] = useState(contribution?.validPeriod?.from ?? '');
    const [validEnd, setValidEnd] = useState(contribution?.validPeriod?.to ?? '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!code.trim()) next.code = 'Выберите вид взноса';

        const r = Number(rate);
        if (!rate.trim() || Number.isNaN(r) || r < 0 || r > 100) {
            next.rate = 'Укажите ставку от 0 до 100%';
        }

        if (!validStart) next.validStart = 'Укажите начало периода';

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        const validPeriod: DateRange = { from: validStart, to: validEnd || null };
        const payload: EmployerContributionFormData = {
            code: code.trim(),
            rate: Number(rate),
            validPeriod,
        };

        if (isEdit && contribution) onUpdate(contribution.id, payload);
        else onCreate(payload);
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title={isEdit ? 'Изменить взнос работодателя' : 'Новый взнос работодателя'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="employer-contribution-form"
                        loading={loading}
                        disabled={loading}
                    >
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form
                id="employer-contribution-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    <FormField label="Вид взноса" required error={errors.code}>
                        {(p) => (
                            <Select
                                {...p}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                options={EMPLOYER_CONTRIBUTION_OPTIONS}
                                disabled={loading || isEdit}
                            />
                        )}
                    </FormField>

                    <FormField label="Ставка, %" required error={errors.rate}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                value={rate}
                                onChange={(e) => setRate(e.target.value)}
                                invalid={Boolean(errors.rate)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Период с" required error={errors.validStart}>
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

                    <FormField label="Период по">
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
