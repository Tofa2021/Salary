import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal } from '../../../components/ui';
import { UpsertWorkNormCommand, WorkNormResult } from '../../../api/work-norms';
import styles from './WorkNormsPage.module.css';

interface Props {
    open: boolean;
    year: number;
    month: number;
    norm: WorkNormResult | null;
    loading: boolean;
    onClose: () => void;
    onConfirm: (year: number, month: number, data: UpsertWorkNormCommand) => void;
}

export function WorkNormFormModal({ open, year, month, norm, loading, onClose, onConfirm }: Props) {
    const [normHours, setNormHours] = useState(norm ? String(norm.normHours) : '');
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        const n = Number(normHours);
        if (Number.isNaN(n) || n <= 0 || n > 744) {
            next.normHours = 'Норма часов от 1 до 744';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        onConfirm(year, month, { year, month, normHours: Number(normHours) });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={`Норма часов на ${month < 10 ? '0' + month : month}.${year}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="work-norm-form"
                        loading={loading}
                        disabled={loading}
                    >
                        Сохранить
                    </Button>
                </>
            }
        >
            <form
                id="work-norm-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <FormField label="Норма часов" required error={errors.normHours}>
                    {(p) => (
                        <Input
                            {...p}
                            type="number"
                            step="0.5"
                            min="1"
                            max="744"
                            value={normHours}
                            onChange={(e) => setNormHours(e.target.value)}
                            invalid={Boolean(errors.normHours)}
                            disabled={loading}
                        />
                    )}
                </FormField>
            </form>
        </Modal>
    );
}
