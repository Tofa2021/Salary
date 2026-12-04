import { FormEvent, useState } from 'react';
import { Button, FormField, Input, Modal, Select } from '../../components/ui';
import { CreateTimeSheetCommand } from '../../api/timesheets';
import { EmployeeResult } from '../../api/employees';
import styles from './TimesheetsPage.module.css';
import { contractsApi } from '../../api/contracts';
import { useQuery } from '@tanstack/react-query';
import { formatDate } from '../../utils/formatDate';

interface TimeSheetFormModalProps {
    open: boolean;
    employees: EmployeeResult[];
    defaultEmployeeId?: number | null;
    loading: boolean;
    onClose: () => void;
    onCreate: (data: CreateTimeSheetCommand, employeeId: number) => void;
}

function firstDayOfMonth(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

function lastDayOfMonth(): string {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(
        last.getDate()
    ).padStart(2, '0')}`;
}

export function TimeSheetFormModal({
    open,
    employees,
    defaultEmployeeId,
    loading,
    onClose,
    onCreate,
}: TimeSheetFormModalProps) {
    const [periodStart, setPeriodStart] = useState(firstDayOfMonth());
    const [periodEnd, setPeriodEnd] = useState(lastDayOfMonth());
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [employeeId, setEmployeeId] = useState(
        defaultEmployeeId ? String(defaultEmployeeId) : ''
    );
    const [manualContractId, setManualContractId] = useState<string>('');

    const empIdNum = Number(employeeId);
    const hasEmployee = employeeId !== '' && !Number.isNaN(empIdNum) && empIdNum > 0;

    const { data: contractsData, isLoading: contractsLoading } = useQuery({
        queryKey: ['contracts', 'by-employee', empIdNum],
        queryFn: () => contractsApi.listByEmployee(empIdNum),
        enabled: hasEmployee,
    });

    const employeeContracts = (contractsData ?? []).filter(
        (c) => Number(c.employeeId) === empIdNum && c.active
    );

    const effectiveContractId =
        manualContractId || (employeeContracts.length === 1 ? String(employeeContracts[0].id) : '');

    function validate(): boolean {
        const next: Record<string, string> = {};
        if (!hasEmployee) next.employeeId = 'Выберите сотрудника';
        if (!periodStart) next.periodStart = 'Укажите начало периода';
        if (!periodEnd) next.periodEnd = 'Укажите конец периода';
        if (periodStart && periodEnd && periodEnd < periodStart) {
            next.periodEnd = 'Конец периода должен быть позже начала';
        }
        if (!effectiveContractId) next.contractId = 'Выберите договор';
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!validate()) return;
        onCreate({ contractId: Number(effectiveContractId), periodStart, periodEnd }, empIdNum);
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="md"
            title="Новый табель учёта рабочего времени"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        type="submit"
                        form="timesheet-form"
                        loading={loading}
                        disabled={loading}
                    >
                        Создать
                    </Button>
                </>
            }
        >
            <form
                id="timesheet-form"
                onSubmit={handleSubmit}
                className={styles.formBody}
                noValidate
            >
                <div className={styles.formGrid}>
                    <FormField label="Сотрудник" required error={errors.employeeId}>
                        {(p) => (
                            <Select
                                {...p}
                                value={employeeId}
                                onChange={(e) => {
                                    setEmployeeId(e.target.value);
                                    setManualContractId('');
                                }}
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

                    <FormField label="Договор" required error={errors.contractId}>
                        {(p) => (
                            <Select
                                {...p}
                                value={effectiveContractId}
                                onChange={(e) => setManualContractId(e.target.value)}
                                disabled={loading || !hasEmployee || contractsLoading}
                            >
                                <option value="">
                                    {!hasEmployee
                                        ? 'Сначала выберите сотрудника'
                                        : contractsLoading
                                          ? 'Загрузка договоров...'
                                          : employeeContracts.length === 0
                                            ? 'Нет активных договоров'
                                            : 'Выберите договор...'}
                                </option>
                                {employeeContracts.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.contractNumber} ({formatDate(c.startDate)} —{' '}
                                        {c.endDate ? formatDate(c.endDate) : 'бессрочно'})
                                    </option>
                                ))}
                            </Select>
                        )}
                    </FormField>

                    <FormField label="Начало периода" required error={errors.periodStart}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={periodStart}
                                onChange={(e) => setPeriodStart(e.target.value)}
                                invalid={Boolean(errors.periodStart)}
                                disabled={loading}
                            />
                        )}
                    </FormField>

                    <FormField label="Конец периода" required error={errors.periodEnd}>
                        {(p) => (
                            <Input
                                {...p}
                                type="date"
                                value={periodEnd}
                                min={periodStart || undefined}
                                onChange={(e) => setPeriodEnd(e.target.value)}
                                invalid={Boolean(errors.periodEnd)}
                                disabled={loading}
                            />
                        )}
                    </FormField>
                </div>
            </form>
        </Modal>
    );
}
