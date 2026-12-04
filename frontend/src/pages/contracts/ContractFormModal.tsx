import { FormEvent, useState } from 'react';
import { Button, Checkbox, FormField, Input, Modal, Select } from '../../components/ui';
import {
    CreateEmploymentContractCommand,
    EmploymentContractResult,
    UpdateEmploymentContractCommand,
} from '../../api/contracts';
import { EmployeeResult } from '../../api/employees';
import styles from './ContractsPage.module.css';
import { ContractType, EmploymentType, PaymentSystem } from '../../types/contracts';
import { DepartmentResult } from '../../api/departments';
import { PositionResult } from '../../api/positions';

interface ContractFormModalProps {
    open: boolean;
    contract?: EmploymentContractResult | null;
    employees: EmployeeResult[];
    departments: DepartmentResult[];
    positions: PositionResult[];
    defaultEmployeeId?: number | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateEmploymentContractCommand) => void;
    onUpdate: (id: number, data: UpdateEmploymentContractCommand) => void;
}

export function ContractFormModal({
    open,
    contract,
    employees,
    departments,
    positions,
    defaultEmployeeId,
    loading,
    onClose,
    onCreate,
    onUpdate,
}: ContractFormModalProps) {
    const isEdit = Boolean(contract);

    const [employeeId, setEmployeeId] = useState(
        contract ? String(contract.employeeId) : defaultEmployeeId ? String(defaultEmployeeId) : ''
    );
    const [contractNumber, setContractNumber] = useState(contract?.contractNumber ?? '');

    const [contractType, setContractType] = useState<ContractType>(
        (contract?.contractType as ContractType) ?? ContractType.FIXED_TERM
    );

    const [startDate, setStartDate] = useState(contract?.startDate ?? '');
    const [endDate, setEndDate] = useState(contract?.endDate ?? '');
    const [mainJob, setMainJob] = useState(contract?.mainJob ?? true);

    const [workHoursPerWeek, setWorkHoursPerWeek] = useState(
        contract?.workHoursPerWeek ? String(contract.workHoursPerWeek) : '40'
    );

    const [paymentSystem, setPaymentSystem] = useState<PaymentSystem>(
        (contract?.paymentSystem as PaymentSystem) ?? PaymentSystem.MONTHLY_SALARY
    );

    const [rateAmount, setRateAmount] = useState<number>(contract?.rateAmount ?? 0);

    const [employmentType, setEmplymentType] = useState<EmploymentType>(
        (contract?.employmentType as EmploymentType) ?? EmploymentType.FULL_TIME
    );

    const [departmentId, setDepartmentId] = useState<number | null>(contract?.departmentId ?? null);

    const [positionId, setPositionId] = useState<number | null>(contract?.positionId ?? null);

    const [errors, setErrors] = useState<Record<string, string>>({});

    const isIndefinite = contractType === ContractType.INDEFINITE;

    function validate(): boolean {
        const next: Record<string, string> = {};

        if (!isEdit) {
            if (!employeeId) next.employeeId = 'Выберите сотрудника';
            if (!contractNumber.trim()) next.contractNumber = 'Укажите номер договора';
            if (!startDate) next.startDate = 'Укажите дату начала';
            if (departmentId == null) next.departmentId = 'Выберите подразделение'; // ←
            if (positionId == null) next.positionId = 'Выберите должность'; // ←

            if (!isIndefinite && !endDate) {
                next.endDate = 'Укажите дату окончания';
            }
            if (!isIndefinite && endDate && startDate && endDate <= startDate) {
                next.endDate = 'Дата окончания должна быть позже даты начала';
            }
        }

        const hoursNum = Number(workHoursPerWeek);
        if (Number.isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 168) {
            next.workHoursPerWeek = 'Укажите часы в неделю (1–168)';
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;

        if (departmentId == null || positionId == null) return;

        const hours = Number(workHoursPerWeek);

        if (isEdit && contract) {
            onUpdate(contract.id, {
                rateAmount,
                employmentType,
                paymentSystem,
                workHoursPerWeek: hours,
            });
        } else {
            onCreate({
                employeeId: Number(employeeId),
                departmentId,
                positionId,
                contractNumber: contractNumber.trim(),
                startDate,
                endDate: isIndefinite ? null : endDate,
                contractType,
                rateAmount,
                employmentType,
                paymentSystem,
                workHoursPerWeek: hours,
                mainJob,
            });
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={
                isEdit
                    ? `Условия оплаты по договору № ${contract?.contractNumber}`
                    : 'Новый трудовой договор'
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button type="submit" form="contract-form" loading={loading} disabled={loading}>
                        {isEdit ? 'Сохранить' : 'Создать'}
                    </Button>
                </>
            }
        >
            <form id="contract-form" onSubmit={handleSubmit} className={styles.formBody} noValidate>
                <div className={styles.formGrid}>
                    {!isEdit && (
                        <>
                            <FormField label="Сотрудник" required error={errors.employeeId}>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={employeeId}
                                        onChange={(e) => setEmployeeId(e.target.value)}
                                        invalid={Boolean(errors.employeeId)}
                                        disabled={loading}
                                    >
                                        <option value="">Выберите сотрудника...</option>
                                        {employees.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.personnelNumber} — {emp.surname} {emp.name}{' '}
                                                {emp.middleName}
                                            </option>
                                        ))}
                                    </Select>
                                )}
                            </FormField>

                            <FormField
                                label="Номер договора"
                                required
                                error={errors.contractNumber}
                            >
                                {(p) => (
                                    <Input
                                        {...p}
                                        placeholder="ТД-2026/01"
                                        value={contractNumber}
                                        onChange={(e) => setContractNumber(e.target.value)}
                                        invalid={Boolean(errors.contractNumber)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            <FormField label="Тип договора" required>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={contractType}
                                        onChange={(e) =>
                                            setContractType(e.target.value as ContractType)
                                        }
                                        disabled={loading}
                                    >
                                        <option value={ContractType.INDEFINITE}>Бессрочный</option>
                                        <option value={ContractType.FIXED_TERM}>Срочный</option>
                                        <option value={ContractType.CONTRACT}>
                                            Договор подряда
                                        </option>
                                    </Select>
                                )}
                            </FormField>

                            <FormField label="Дата начала" required error={errors.startDate}>
                                {(p) => (
                                    <Input
                                        {...p}
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        invalid={Boolean(errors.startDate)}
                                        disabled={loading}
                                    />
                                )}
                            </FormField>

                            {!isIndefinite && (
                                <FormField label="Дата окончания" required error={errors.endDate}>
                                    {(p) => (
                                        <Input
                                            {...p}
                                            type="date"
                                            value={endDate}
                                            min={startDate || undefined}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            invalid={Boolean(errors.endDate)}
                                            disabled={loading}
                                        />
                                    )}
                                </FormField>
                            )}

                            <FormField label="Подразделение" required error={errors.departmentId}>
                                {(p) => (
                                    <Select
                                        {...p}
                                        value={departmentId ?? ''}
                                        onChange={(e) =>
                                            setDepartmentId(
                                                e.target.value ? Number(e.target.value) : null
                                            )
                                        }
                                        invalid={Boolean(errors.departmentId)}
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
                                        value={positionId ?? ''}
                                        onChange={(e) =>
                                            setPositionId(
                                                e.target.value ? Number(e.target.value) : null
                                            )
                                        }
                                        invalid={Boolean(errors.positionId)}
                                        disabled={loading}
                                    >
                                        <option value="">Выберите должность...</option>
                                        {positions.map((pos) => (
                                            <option key={pos.id} value={pos.id}>
                                                {pos.name}
                                            </option>
                                        ))}
                                    </Select>
                                )}
                            </FormField>
                        </>
                    )}

                    <FormField label="Система оплаты" required>
                        {(p) => (
                            <Select
                                {...p}
                                value={paymentSystem}
                                onChange={(e) => setPaymentSystem(e.target.value as PaymentSystem)}
                                disabled={loading}
                            >
                                <option value={PaymentSystem.MONTHLY_SALARY}>Месячный оклад</option>
                                <option value={PaymentSystem.HOURLY_RATE}>Почасовая оплата</option>
                                <option value={PaymentSystem.TARIFF}>Тарифная сетка</option>
                                <option value={PaymentSystem.PIECEWORK}>Сдельная оплата</option>
                                <option value={PaymentSystem.COMMISSION}>Комиссионная</option>
                            </Select>
                        )}
                    </FormField>

                    {paymentSystem === PaymentSystem.MONTHLY_SALARY && (
                        <FormField label="Оклад" required error={errors.baseSalary}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={rateAmount}
                                    onChange={(e) => setRateAmount(Number(e.target.value))}
                                    invalid={Boolean(errors.baseSalary)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    {paymentSystem === PaymentSystem.HOURLY_RATE && (
                        <FormField label="Часовая ставка" required error={errors.hourlyRate}>
                            {(p) => (
                                <Input
                                    {...p}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={rateAmount}
                                    onChange={(e) => setRateAmount(Number(e.target.value))}
                                    invalid={Boolean(errors.hourlyRate)}
                                    disabled={loading}
                                />
                            )}
                        </FormField>
                    )}

                    <FormField label="Форма занятости" required error={errors.employmentType}>
                        {(p) => (
                            <Select
                                {...p}
                                value={employmentType}
                                onChange={(e) => setEmplymentType(e.target.value as EmploymentType)}
                                disabled={loading}
                            >
                                <option value={EmploymentType.FULL_TIME}>Полная</option>
                                <option value={EmploymentType.PART_TIME}>Частичная</option>
                            </Select>
                        )}
                    </FormField>

                    <FormField
                        label="Норма часов в неделю"
                        required
                        error={errors.workHoursPerWeek}
                    >
                        {(p) => (
                            <Input
                                {...p}
                                type="number"
                                step="0.5"
                                min="1"
                                max="168"
                                value={workHoursPerWeek}
                                onChange={(e) => setWorkHoursPerWeek(e.target.value)}
                                invalid={Boolean(errors.workHoursPerWeek)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>

                {!isEdit && (
                    <Checkbox
                        label="Основное место работы"
                        checked={mainJob}
                        onChange={(e) => setMainJob(e.target.checked)}
                        disabled={loading}
                    />
                )}
            </form>
        </Modal>
    );
}
