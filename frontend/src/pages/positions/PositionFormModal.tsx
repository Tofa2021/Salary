import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal } from '../../components/ui';
import { PositionCommand, PositionResult } from '../../api/positions';
import styles from './PositionsPage.module.css';

interface PositionFormModalProps {
    open: boolean;
    position?: PositionResult | null;
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: PositionCommand) => void;
}

export function PositionFormModal({
    open,
    position,
    loading,
    onClose,
    onSubmit,
}: PositionFormModalProps) {
    const isEdit = Boolean(position);

    const [name, setName] = useState(position?.name ?? '');
    const [tariffCategory, setTariffCategory] = useState(
        position ? String(position.tariffCategory) : '1'
    );
    const [tariffCoefficient, setTariffCoefficient] = useState(
        position ? String(position.tariffCoefficient) : '1.00'
    );
    const [qualificationRequirements, setQualificationRequirements] = useState(
        position?.qualificationRequirements ?? ''
    );
    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        const cat = Number(tariffCategory);
        const coeff = Number(tariffCoefficient);

        if (!name.trim()) next.name = 'Введите наименование должности';
        if (!tariffCategory || Number.isNaN(cat) || cat < 1) {
            next.tariffCategory = 'Укажите корректный разряд (от 1)';
        }
        if (!tariffCoefficient || Number.isNaN(coeff) || coeff <= 0) {
            next.tariffCoefficient = 'Коэффициент должен быть больше 0';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        onSubmit({
            name: name.trim(),
            tariffCategory: Number(tariffCategory),
            tariffCoefficient: Number(tariffCoefficient),
            qualificationRequirements: qualificationRequirements.trim(),
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title={isEdit ? 'Редактирование должности' : 'Новая должность'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="position-form" loading={loading} disabled={loading}>
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form id="position-form" onSubmit={handleSubmit} className={styles.formBody} noValidate>
                <FormField label="Наименование должности" required error={errors.name}>
                    {(p) => (
                        <Input
                            {...p}
                            placeholder="Например: Ведущий инженер-программист"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            invalid={Boolean(errors.name)}
                            disabled={loading}
                        />
                    )}
                </FormField>

                <div className={styles.formGrid}>
                    <FormField label="Тарифный разряд" required error={errors.tariffCategory}>
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                min={1}
                                max={27}
                                value={tariffCategory}
                                onChange={(e) => setTariffCategory(e.target.value)}
                                invalid={Boolean(errors.tariffCategory)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField
                        label="Тарифный коэффициент"
                        required
                        error={errors.tariffCoefficient}
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={tariffCoefficient}
                                onChange={(e) => setTariffCoefficient(e.target.value)}
                                invalid={Boolean(errors.tariffCoefficient)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>

                <FormField label="Квалификационные требования">
                    {(p) => (
                        <textarea
                            {...p}
                            className={styles.textarea}
                            placeholder="Образование, стаж работы, необходимые навыки..."
                            value={qualificationRequirements}
                            onChange={(e) => setQualificationRequirements(e.target.value)}
                            disabled={loading}
                        />
                    )}
                </FormField>
            </form>
        </Modal>
    );
}
