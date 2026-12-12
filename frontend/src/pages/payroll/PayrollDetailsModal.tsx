import { Button, Modal } from '../../components/ui';
import { PayrollLineView, PayrollResult } from '../../api/payrolls';
import styles from './PayrollPage.module.css';
import { formatPeriod } from '../../utils/formatDate';

const STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Черновик',
    CALCULATED: 'Рассчитан',
    APPROVED: 'Утверждён',
    CANCELLED: 'Отменён',
};

const LINE_TYPE_LABELS: Record<string, string> = {
    BASE: 'Базовая оплата',
    OVERTIME: 'Сверхурочные',
    NIGHT: 'Ночные',
    HOLIDAY: 'Праздничные / выходные',
    BONUS: 'Премии и надбавки',
    STATUTORY_WITHHOLDING: 'Обязательные удержания',
    DEDUCTION: 'Прочие удержания',
    EMPLOYER_CONTRIBUTION: 'Взносы работодателя',
};

const formatLineDescription = (description: string) => {
    const parts = description.split(' ');
    return `${LINE_DESCRIPTION_LABELS[parts[0]]} ${parts[1]}`;
};

const LINE_DESCRIPTION_LABELS: Record<string, string> = {
    FSZN_EMPLOYER: 'ФСЗН работодателя',
    BELGOSSTRAKH: 'Белгосстрах',
};

const formatAccuralLineDescription = (description: string) => {
    if (!description) return '';

    const afterColon = description.includes(':')
        ? description.split(':').slice(1).join(':')
        : description;

    const withoutType = afterColon.replace(/\s*\([^)]*\)\s*$/, '');

    return withoutType.trim();
};

function formatAmount(amount: number, currency: string): string {
    return `${amount.toFixed(2)} ${currency}`;
}

interface Props {
    payroll: PayrollResult | null;
    employeeName: string;
    canEdit: boolean;
    busy: boolean;
    onClose: () => void;
    onApprove: (id: number) => void;
    onCancel: (id: number) => void;
    onRecalculate: (id: number) => void;
    onDelete: (id: number) => void;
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
    onDelete,
}: Props) {
    if (!payroll) return null;

    const isCalculated = payroll.status === 'CALCULATED' || payroll.status === 'DRAFT';
    const isApproved = payroll.status === 'APPROVED';
    const canDelete = payroll.status === 'CANCELLED' || payroll.status === 'DRAFT';

    const withholdingsAndDeductions = (payroll.lines ?? []).filter(
        (l: PayrollLineView) => l.type === 'STATUTORY_WITHHOLDING' || l.type === 'DEDUCTION'
    );
    const employerLines = (payroll.lines ?? []).filter(
        (l: PayrollLineView) => l.type === 'EMPLOYER_CONTRIBUTION'
    );
    const accrualLines = (payroll.lines ?? []).filter(
        (l: PayrollLineView) =>
            l.type !== 'STATUTORY_WITHHOLDING' &&
            l.type !== 'DEDUCTION' &&
            l.type !== 'EMPLOYER_CONTRIBUTION'
    );

    const employerTotal: number = employerLines.reduce(
        (accumulator, line) => accumulator + line.amount,
        0
    );

    const accuralTotal = accrualLines.reduce((accumulator, line) => accumulator + line.amount, 0);

    return (
        <Modal
            open={!!payroll}
            onClose={onClose}
            title={`Расчёт за ${formatPeriod(payroll.periodStart, payroll.periodEnd)} — ${employeeName}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={busy}>
                        Закрыть
                    </Button>
                    {canEdit && canDelete && (
                        <Button
                            variant="danger"
                            disabled={busy}
                            onClick={() => {
                                if (
                                    window.confirm(
                                        `Удалить расчёт за ${formatPeriod(
                                            payroll.periodStart,
                                            payroll.periodEnd
                                        )} (${employeeName})?`
                                    )
                                ) {
                                    onDelete(payroll.id);
                                }
                            }}
                        >
                            Удалить
                        </Button>
                    )}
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
                        {formatPeriod(payroll.periodStart, payroll.periodEnd)}
                    </span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Статус</span>
                    <span className={styles.detailValue}>
                        {STATUS_LABELS[payroll.status] ?? payroll.status}
                    </span>
                </div>

                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Общие затраты работодателя</span>
                    <span className={styles.detailValue}>
                        {formatAmount(payroll.employerCost, payroll.currency)}
                    </span>
                </div>

                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Итого к выплате (Net)</span>
                    <span className={styles.detailValue}>
                        {formatAmount(payroll.net, payroll.currency)}
                    </span>
                </div>

                {/* <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Всего начислено (Gross)</span>
                    <span className={styles.detailValue}>
                        {formatAmount(payroll.gross, payroll.currency)}
                    </span>
                </div>
                <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Удержания и налоги</span>
                    <span className={styles.detailValue}>
                        −{formatAmount(payroll.withholdings, payroll.currency)}
                    </span>
                </div> */}

                {accrualLines.length > 0 && (
                    <div className={styles.deductionsBlock}>
                        <div className={styles.deductionsTitle}>Начисления</div>
                        {accrualLines.map((line, idx) => (
                            <div key={`${line.code}-${idx}`} className={styles.deductionItem}>
                                <span>
                                    {formatAccuralLineDescription(line.description) ||
                                        LINE_TYPE_LABELS[line.type] ||
                                        line.code}
                                </span>
                                <span>{formatAmount(line.amount, payroll.currency)}</span>
                            </div>
                        ))}
                        <div className={styles.totalLine}>
                            <span>Итого</span>
                            <span>{formatAmount(accuralTotal, payroll.currency)}</span>
                        </div>
                    </div>
                )}

                {withholdingsAndDeductions.length > 0 && (
                    <div className={styles.deductionsBlock}>
                        <div className={styles.deductionsTitle}>Налоги и удержания</div>
                        {withholdingsAndDeductions.map((line, idx) => (
                            <div key={`${line.code}-${idx}`} className={styles.deductionItem}>
                                <span>
                                    {line.description || LINE_TYPE_LABELS[line.type] || line.code}
                                </span>
                                <span>−{formatAmount(line.amount, payroll.currency)}</span>
                            </div>
                        ))}
                        <div className={styles.totalLine}>
                            <span>Итого</span>
                            <span>−{formatAmount(payroll.withholdings, payroll.currency)}</span>
                        </div>
                    </div>
                )}

                {employerLines.length > 0 && (
                    <div className={styles.deductionsBlock}>
                        <div className={styles.deductionsTitle}>Взносы работодателя</div>
                        {employerLines.map((line, idx) => (
                            <div key={`${line.code}-${idx}`} className={styles.deductionItem}>
                                <span>
                                    {formatLineDescription(line.description) ||
                                        LINE_TYPE_LABELS[line.type] ||
                                        line.code}
                                </span>
                                <span>{formatAmount(line.amount, payroll.currency)}</span>
                            </div>
                        ))}
                        <div className={styles.totalLine}>
                            <span>Итого</span>
                            <span>{formatAmount(employerTotal, payroll.currency)}</span>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
