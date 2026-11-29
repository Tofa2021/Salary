import { Button, Modal } from '../../components/ui';
import { PayrollResult, PayrollStatus } from '../../api/payrolls';
import { formatMoney } from '../../types/moneys';
import styles from './PayrollPage.module.css';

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

const STATUS_LABELS: Record<PayrollStatus, string> = {
    DRAFT: 'Черновик',
    CALCULATED: 'Рассчитан',
    APPROVED: 'Утверждён',
    CANCELLED: 'Отменён',
};

interface Props {
    payroll: PayrollResult | null;
    employeeName: string;
    canEdit: boolean;
    busy: boolean;
    onClose: () => void;
    onApprove: (id: number) => void;
    onCancel: (id: number) => void;
    onRecalculate: (id: number) => void;
}

export function PayrollDetailsModal({
    payroll,
    employeeName,
    canEdit,
    busy,
    onClose,
    onApprove,
    onCancel,
    onRecalculate,
}: Props) {
    if (!payroll) return null;

    const isCalculated = payroll.status === 'CALCULATED' || payroll.status === 'DRAFT';
    const isApproved = payroll.status === 'APPROVED';

    return (
        <Modal
            open={!!payroll}
            onClose={onClose}
            title={`Расчёт #${payroll.id} — ${employeeName}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={busy}>
                        Закрыть
                    </Button>
                    {canEdit && isCalculated && (
                        <>
                            <Button
                                variant="secondary"
                                onClick={() => onRecalculate(payroll.id)}
                                loading={busy}
                            >
                                Пересчитать
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => onApprove(payroll.id)}
                                loading={busy}
                            >
                                Утвердить
                            </Button>
                        </>
                    )}
                    {canEdit && isApproved && (
                        <Button
                            variant="danger"
                            onClick={() => onCancel(payroll.id)}
                            loading={busy}
                        >
                            Отменить расчёт
                        </Button>
                    )}
                </>
            }
        >
            <div className={styles.detailsGrid}>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Период</span>
                    <span className={styles.detailValue}>
                        {MONTHS[payroll.month - 1]} {payroll.year}
                    </span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Статус</span>
                    <span className={styles.detailValue}>
                        {STATUS_LABELS[payroll.status] ?? payroll.status}
                    </span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Базовый оклад / тариф</span>
                    <span className={styles.detailValue}>{formatMoney(payroll.base)}</span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Всего начислено (Gross)</span>
                    <span className={styles.detailValue}>{formatMoney(payroll.gross)}</span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Подоходный налог</span>
                    <span className={styles.detailValue}>−{formatMoney(payroll.tax)}</span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Страховые взносы сотрудника</span>
                    <span className={styles.detailValue}>
                        −{formatMoney(payroll.socialEmployee)}
                    </span>
                </div>

                {(payroll.deductions?.length ?? 0) > 0 && (
                    <div className={styles.deductionsBlock}>
                        <div className={styles.deductionsTitle}>Детализация удержаний</div>
                        {payroll.deductions.map((d, idx) => (
                            <div key={d.id ?? idx} className={styles.deductionItem}>
                                <span>{d.description || d.type || `Удержание #${idx + 1}`}</span>
                                <span>−{formatMoney(d.amount)}</span>
                            </div>
                        ))}
                    </div>
                )}

                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Взносы работодателя</span>
                    <span className={styles.detailValue}>
                        {formatMoney(payroll.employerContributions)}
                    </span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Общие затраты работодателя</span>
                    <span className={styles.detailValue}>{formatMoney(payroll.employerCost)}</span>
                </div>

                <div className={`${styles.detailItem} ${styles.detailHighlight}`}>
                    <span className={styles.detailLabel}>Итого к выплате (Net)</span>
                    <span className={styles.detailValue}>{formatMoney(payroll.net)}</span>
                </div>
            </div>
        </Modal>
    );
}
