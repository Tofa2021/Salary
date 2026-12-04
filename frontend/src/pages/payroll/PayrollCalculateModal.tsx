import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Input, Modal, Select } from '../../components/ui';
import { CalculatePayrollCommand } from '../../api/payrolls';
import { EmployeeResult } from '../../api/employees';
import { contractsApi, EmploymentContractResult } from '../../api/contracts';
import styles from './PayrollPage.module.css';
import { PaymentSystem } from '../../types/contracts';

const MONTHS = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
];

interface Props {
    open: boolean;
    employees: EmployeeResult[];
    defaultYear?: number;
    defaultMonth?: number;
    loading: boolean;
    onClose: () => void;
    onConfirm: (payload: CalculatePayrollCommand) => void;
}

function formatContractLabel(c: EmploymentContractResult): string {
    const mainBadge = c.mainJob ? ' • Основное' : ' • Совместительство';
    const statusBadge = c.active ? '' : ' (неактивен)';
    const number = c.contractNumber ? `№ ${c.contractNumber}` : 'Договор без номера';
    return `${number} • ${c.paymentSystem} • ${c.rateAmount} BYN${mainBadge}${statusBadge}`;
}

export function PayrollCalculateModal({
    open,
    employees,
    defaultYear,
    defaultMonth,
    loading,
    onClose,
    onConfirm,
}: Props) {
    const now = new Date();
    const initialEmployeeId = employees[0]?.id ? String(employees[0].id) : '';

    const [employeeId, setEmployeeId] = useState<string>(initialEmployeeId);
    const [selectedContractId, setSelectedContractId] = useState<string>('');
    const [year, setYear] = useState<number>(defaultYear ?? now.getFullYear());
    const [month, setMonth] = useState<number>(defaultMonth ?? now.getMonth() + 1);
    const [unitsProduced, setUnitsProduced] = useState<string>('');
    const [salesAmount, setSalesAmount] = useState<string>('');

    const effectiveEmployeeId = employeeId || initialEmployeeId;
    const numericEmployeeId = Number(effectiveEmployeeId);

    const {
        data: contracts = [],
        isLoading: contractsLoading,
        isError: contractsError,
    } = useQuery({
        queryKey: ['contracts', 'by-employee', numericEmployeeId],
        queryFn: () => contractsApi.listByEmployee(numericEmployeeId),
        enabled: open && numericEmployeeId > 0,
    });

    const effectiveContractId = useMemo(() => {
        if (!contracts.length) return '';
        const matched = contracts.find((c) => String(c.id) === selectedContractId);
        if (matched) return String(matched.id);
        const preferred = contracts.find((c) => c.active) ?? contracts[0];
        return String(preferred.id);
    }, [contracts, selectedContractId]);

    const selectedContract = useMemo(
        () => contracts.find((c) => String(c.id) === effectiveContractId),
        [contracts, effectiveContractId]
    );
    const isPiecework = selectedContract?.paymentSystem === PaymentSystem.PIECEWORK;
    const isCommission = selectedContract?.paymentSystem === PaymentSystem.COMMISSION;

    const employeeOptions = useMemo(
        () =>
            employees.map((emp) => ({
                value: String(emp.id),
                label:
                    `${emp.surname} ${emp.name} ${emp.middleName}`.trim() +
                    ` (${emp.personnelNumber})`,
            })),
        [employees]
    );

    const contractOptions = useMemo(
        () =>
            contracts.map((c) => ({
                value: String(c.id),
                label: formatContractLabel(c),
            })),
        [contracts]
    );

    const monthOptions = MONTHS.map((label, idx) => ({
        value: String(idx + 1),
        label,
    }));

    const handleEmployeeChange = (value: string) => {
        setEmployeeId(value);
        setSelectedContractId('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!effectiveContractId) return;
        onConfirm({
            contractId: Number(effectiveContractId),
            year,
            month,
            ...(isPiecework ? { unitsProduced: Number(unitsProduced) } : {}),
            ...(isCommission ? { salesAmount: Number(salesAmount) } : {}),
        });
    };

    const canSubmit =
        Boolean(effectiveEmployeeId && effectiveContractId) &&
        !contractsLoading &&
        !loading &&
        (!isPiecework || (unitsProduced !== '' && Number(unitsProduced) >= 0)) &&
        (!isCommission || (salesAmount !== '' && Number(salesAmount) >= 0));

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Рассчитать заработную плату"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Отмена
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={!canSubmit}
                    >
                        Рассчитать
                    </Button>
                </>
            }
        >
            <form onSubmit={handleSubmit} className={styles.modalForm}>
                <label className={styles.modalForm}>
                    <span className={styles.subText}>Сотрудник</span>
                    <Select
                        value={effectiveEmployeeId}
                        options={employeeOptions}
                        onChange={(e) => handleEmployeeChange(e.target.value)}
                        disabled={loading}
                        required
                    />
                </label>

                <label className={styles.modalForm}>
                    <span className={styles.subText}>Договор</span>
                    <Select
                        value={effectiveContractId}
                        options={contractOptions}
                        onChange={(e) => setSelectedContractId(e.target.value)}
                        disabled={loading || contractsLoading || contractOptions.length === 0}
                        required
                    />
                    {contractsLoading && (
                        <span className={styles.subText}>Загрузка договоров сотрудника...</span>
                    )}
                    {!contractsLoading && contractsError && (
                        <span className={styles.subText}>Не удалось загрузить договоры</span>
                    )}
                    {!contractsLoading &&
                        !contractsError &&
                        effectiveEmployeeId &&
                        contractOptions.length === 0 && (
                            <span className={styles.subText}>
                                У выбранного сотрудника нет договоров
                            </span>
                        )}
                </label>

                <div className={styles.row2}>
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Год</span>
                        <Input
                            type="number"
                            value={String(year)}
                            onChange={(e) => setYear(Number(e.target.value))}
                            disabled={loading}
                            required
                        />
                    </label>
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Месяц</span>
                        <Select
                            value={String(month)}
                            options={monthOptions}
                            onChange={(e) => setMonth(Number(e.target.value))}
                            disabled={loading}
                            required
                        />
                    </label>
                </div>

                {isPiecework && (
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Объём выработки (ед.)</span>
                        <Input
                            type="number"
                            min="0"
                            step="any"
                            value={unitsProduced}
                            onChange={(e) => setUnitsProduced(e.target.value)}
                            disabled={loading}
                            required
                        />
                    </label>
                )}

                {isCommission && (
                    <label className={styles.modalForm}>
                        <span className={styles.subText}>Сумма продаж (BYN)</span>
                        <Input
                            type="number"
                            min="0"
                            step="any"
                            value={salesAmount}
                            onChange={(e) => setSalesAmount(e.target.value)}
                            disabled={loading}
                            required
                        />
                    </label>
                )}
            </form>
        </Modal>
    );
}
