import { FormEvent, useState } from 'react';
import { Button, Checkbox, FormField, Input, Modal, Select } from '../../components/ui';
import { CreateEmployeeCommand, EmployeeResult, Gender } from '../../api/employees';
import styles from './EmployeesPage.module.css';

interface EmployeeFormModalProps {
    open: boolean;
    employee?: EmployeeResult | null;
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: CreateEmployeeCommand) => void;
}

export function EmployeeFormModal({
    open,
    employee,
    loading,
    onClose,
    onSubmit,
}: EmployeeFormModalProps) {
    const isEdit = Boolean(employee);

    const [personnelNumber, setPersonnelNumber] = useState(employee?.personnelNumber ?? '');
    const [surname, setSurname] = useState(employee?.surname ?? '');
    const [name, setName] = useState(employee?.name ?? '');
    const [middleName, setMiddleName] = useState(employee?.middleName ?? '');
    const [gender, setGender] = useState<Gender>(employee?.gender ?? 'MALE');
    const [birthDate, setBirthDate] = useState(employee?.birthDate ?? '');
    const [hireDate, setHireDate] = useState(employee?.hireDate ?? '');
    const [childrenCount, setChildrenCount] = useState(String(employee?.childrenCount ?? 0));
    const [disabled, setDisabled] = useState(employee?.disabled ?? false);

    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!personnelNumber.trim()) next.personnelNumber = 'Укажите табельный номер';
        if (!surname.trim()) next.surname = 'Укажите фамилию';
        if (!name.trim()) next.name = 'Укажите имя';
        if (!birthDate) next.birthDate = 'Укажите дату рождения';
        if (!hireDate) next.hireDate = 'Укажите дату приёма';

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        onSubmit({
            personnelNumber: personnelNumber.trim(),
            surname: surname.trim(),
            name: name.trim(),
            middleName: middleName.trim(),
            gender,
            birthDate,
            hireDate,
            childrenCount: Number(childrenCount) || 0,
            disabled,
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={isEdit ? 'Редактирование сотрудника' : 'Новый сотрудник'}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="employee-form" loading={loading} disabled={loading}>
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form id="employee-form" onSubmit={handleSubmit} className={styles.formBody} noValidate>
                <div className={styles.formGrid}>
                    <FormField label="Табельный номер" required error={errors.personnelNumber}>
                        {(p) => (
                            <Input
                                {...p}
                                value={personnelNumber}
                                onChange={(e) => setPersonnelNumber(e.target.value)}
                                invalid={Boolean(errors.personnelNumber)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Фамилия" required error={errors.surname}>
                        {(p) => (
                            <Input
                                {...p}
                                value={surname}
                                onChange={(e) => setSurname(e.target.value)}
                                invalid={Boolean(errors.surname)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Имя" required error={errors.name}>
                        {(p) => (
                            <Input
                                {...p}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                invalid={Boolean(errors.name)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Отчество">
                        {(p) => (
                            <Input
                                {...p}
                                value={middleName}
                                onChange={(e) => setMiddleName(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Пол" required>
                        {(p) => (
                            <Select
                                {...p}
                                className={styles.select}
                                value={gender}
                                onChange={(e) => setGender(e.target.value as Gender)}
                                disabled={loading}
                            >
                                <option value="MALE">Мужской</option>
                                <option value="FEMALE">Женский</option>
                            </Select>
                        )}
                    </FormField>

                    <FormField label="Дата рождения" required error={errors.birthDate}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={birthDate}
                                onChange={(e) => setBirthDate(e.target.value)}
                                invalid={Boolean(errors.birthDate)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Дата приёма" required error={errors.hireDate}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={hireDate}
                                onChange={(e) => setHireDate(e.target.value)}
                                invalid={Boolean(errors.hireDate)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Количество детей">
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                min={0}
                                value={childrenCount}
                                onChange={(e) => setChildrenCount(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>

                <Checkbox
                    label="Наличие инвалидности (для налоговых льгот)"
                    checked={disabled}
                    onChange={(e) => setDisabled(e.target.checked)}
                    disabled={loading}
                />
            </form>
        </Modal>
    );
}
