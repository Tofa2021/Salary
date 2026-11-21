import { Button, Modal } from '../../components/ui';
import { PayrollResult } from '../../api/payrolls';
import { formatMoney } from '../../types/moneys';
import styles from './PayrollPage.module.css';

interface PayrollDetailsModalProps {
    open: boolean;
    payroll: PayrollResult | null;
    loading: boolean;
    onClose: () => void;
    onApprove: () => void;
    onCancel: () => void;
    onRecalculate: () => void;
}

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

export function PayrollDetailsModal({
    open,
    payroll,
    loading,
    onClose,
    onApprove,
    onCancel,
    onRecalculate,
}: PayrollDetailsModalProps) {
    if (!payroll) return null;

    const isCalculated = payroll.status === 'CALCULATED';

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={`Расчёт за ${MONTHS[payroll.period.month - 1]} ${payroll.period.year}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Закрыть
                    </Button>
                    {isCalculated && (
                        <>
                            <Button variant="secondary" onClick={onRecalculate} disabled={loading}>
                                Пересчитать
                            </Button>
                            <Button onClick={onApprove} disabled={loading} loading={loading}>
                                Утвердить
                            </Button>
                        </>
                    )}
                    {payroll.status === 'APPROVED' && (
                        <Button
                            variant="danger"
                            onClick={onCancel}
                            disabled={loading}
                            loading={loading}
                        >
                            Отменить
                        </Button>
                    )}
                </>
            }
        >
            <div className={styles.details}>
                <div className={styles.detailsGrid}>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>База</span>
                        <span>{formatMoney(payroll.base)}</span>
                    </div>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Начислено (gross)</span>
                        <span>{formatMoney(payroll.gross)}</span>
                    </div>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Подоходный налог</span>
                        <span className={styles.negative}>−{formatMoney(payroll.tax)}</span>
                    </div>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Соц. взносы (сотрудник)</span>
                        <span className={styles.negative}>
                            −{formatMoney(payroll.socialEmployee)}
                        </span>
                    </div>
                    {payroll.deductions.map((d, i) => (
                        <div key={i} className={styles.detailItem}>
                            <span className={styles.detailLabel}>Удержание #{i + 1}</span>
                            <span className={styles.negative}>−{formatMoney(d)}</span>
                        </div>
                    ))}
                    <div className={`${styles.detailItem} ${styles.detailTotal}`}>
                        <span className={styles.detailLabel}>К выплате (net)</span>
                        <span>{formatMoney(payroll.net)}</span>
                    </div>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Взносы работодателя</span>
                        <span>{formatMoney(payroll.employerContributions)}</span>
                    </div>
                    <div className={styles.detailItem}>
                        <span className={styles.detailLabel}>Стоимость для работодателя</span>
                        <span>{formatMoney(payroll.employerCost)}</span>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
