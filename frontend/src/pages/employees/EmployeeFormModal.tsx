import { FormEvent, useState } from 'react';
import { Button, Checkbox, FormField, Input, Modal, Select } from '../../components/ui';
import { CreateEmployeeCommand, EmployeeResult, Gender } from '../../api/employees';
import { DepartmentResult } from '../../api/departments';
import { PositionResult } from '../../api/positions';
import styles from './EmployeesPage.module.css';

interface EmployeeFormModalProps {
    open: boolean;
    employee?: EmployeeResult | null;
    departments: DepartmentResult[];
    positions: PositionResult[];
    loading: boolean;
    onClose: () => void;
    onSubmit: (data: CreateEmployeeCommand) => void;
}

export function EmployeeFormModal({
    open,
    employee,
    departments,
    positions,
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
    const [passportSeries, setPassportSeries] = useState(employee?.passportSeries ?? '');
    const [passportNumber, setPassportNumber] = useState(employee?.passportNumber ?? '');
    const [identificationNumber, setIdentificationNumber] = useState(
        employee?.identificationNumber ?? ''
    );
    const [email, setEmail] = useState(employee?.email ?? '');
    const [phone, setPhone] = useState(employee?.phone ?? '');
    const [departmentId, setDepartmentId] = useState(
        employee?.departmentId ? String(employee.departmentId) : ''
    );
    const [positionId, setPositionId] = useState(
        employee?.positionId ? String(employee.positionId) : ''
    );
    const [employmentType, setEmploymentType] = useState(employee?.employmentType ?? 'FULL_TIME');
    const [childrenCount, setChildrenCount] = useState(String(employee?.childrenCount ?? 0));
    const [disable, setDisable] = useState(employee?.disable ?? false);

    const [errors, setErrors] = useState<Record<string, string>>({});

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!personnelNumber.trim()) next.personnelNumber = 'Укажите табельный номер';
        if (!surname.trim()) next.surname = 'Укажите фамилию';
        if (!name.trim()) next.name = 'Укажите имя';
        if (!birthDate) next.birthDate = 'Укажите дату рождения';
        if (!hireDate) next.hireDate = 'Укажите дату приёма';
        if (!passportSeries.trim()) next.passportSeries = 'Укажите серию';
        if (!passportNumber.trim()) next.passportNumber = 'Укажите номер';
        if (!identificationNumber.trim()) next.identificationNumber = 'Укажите личный номер';
        if (!departmentId) next.departmentId = 'Выберите подразделение';
        if (!positionId) next.positionId = 'Выберите должность';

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
            passportSeries: passportSeries.trim(),
            passportNumber: passportNumber.trim(),
            identificationNumber: identificationNumber.trim(),
            email: email.trim(),
            phone: phone.trim(),
            departmentId: Number(departmentId),
            positionId: Number(positionId),
            employmentType: employmentType.trim(),
            childrenCount: Number(childrenCount) || 0,
            disable,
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

                    <FormField label="Тип занятости" required>
                        {(p) => (
                            <Select
                                {...p}
                                className={styles.select}
                                value={employmentType}
                                onChange={(e) => setEmploymentType(e.target.value)}
                                disabled={loading}
                            >
                                <option value="FULL_TIME">Основное место работы</option>
                                <option value="PART_TIME">Внешнее совместительство</option>
                                <option value="CONTRACT">Договор подряда</option>
                            </Select>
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

                    <FormField label="Серия паспорта" required error={errors.passportSeries}>
                        {(p) => (
                            <Input
                                {...p}
                                placeholder="MP"
                                value={passportSeries}
                                onChange={(e) => setPassportSeries(e.target.value)}
                                invalid={Boolean(errors.passportSeries)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                    <FormField label="Номер паспорта" required error={errors.passportNumber}>
                        {(p) => (
                            <Input
                                {...p}
                                placeholder="1234567"
                                value={passportNumber}
                                onChange={(e) => setPassportNumber(e.target.value)}
                                invalid={Boolean(errors.passportNumber)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField
                        label="Идентификационный номер"
                        required
                        error={errors.identificationNumber}
                    >
                        {(p) => (
                            <Input
                                {...p}
                                value={identificationNumber}
                                onChange={(e) => setIdentificationNumber(e.target.value)}
                                invalid={Boolean(errors.identificationNumber)}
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

                    <FormField label="Email">
                        {(p) => (
                            <Input
                                {...p}
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Телефон">
                        {(p) => (
                            <Input
                                {...p}
                                placeholder="+375 (29) 000-00-00"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Подразделение" required error={errors.departmentId}>
                        {(p) => (
                            <Select
                                {...p}
                                className={`${styles.select} ${errors.departmentId ? styles.selectInvalid : ''}`}
                                value={departmentId}
                                onChange={(e) => setDepartmentId(e.target.value)}
                                disabled={loading}
                            >
                                <option value="">Выберите подразделение...</option>
                                {departments.map((dept) => (
                                    <option key={dept.id} value={dept.id}>
                                        {dept.code} — {dept.name}
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>

                    <FormField label="Должность" required error={errors.positionId}>
                        {(p) => (
                            <Select
                                {...p}
                                className={`${styles.select} ${errors.positionId ? styles.selectInvalid : ''}`}
                                value={positionId}
                                onChange={(e) => setPositionId(e.target.value)}
                                disabled={loading}
                            >
                                <option value="">Выберите должность...</option>
                                {positions.map((pos) => (
                                    <option key={pos.id} value={pos.id}>
                                        {pos.name} (разряд {pos.tariffCategory})
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>
                </div>

                <Checkbox
                    label="Наличие инвалидности (для налоговых льгот)"
                    checked={disable}
                    onChange={(e) => setDisable(e.target.checked)}
                    disabled={loading}
                />
            </form>
        </Modal>
    );
}
