import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/ui';
import { DayHoursValue, validateDayHours } from './dayHours';
import styles from './TimesheetGridModal.module.css';

function num(value: string): number {
    if (value.trim() === '') return 0;
    return Number(value);
}

interface Props {
    anchor: HTMLElement;
    dayLabel: string;
    typeLabel: string;
    value: DayHoursValue;
    onApply: (value: DayHoursValue) => void;
    onClose: () => void;
}

export function TimesheetDayEditor({
    anchor,
    dayLabel,
    typeLabel,
    value,
    onApply,
    onClose,
}: Props) {
    const [draft, setDraft] = useState<DayHoursValue>(value);
    const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const rect = anchor.getBoundingClientRect();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        let top = rect.bottom + 6;
        if (top + h > vh - 8) top = Math.max(8, rect.top - h - 6);
        let left = rect.left + rect.width / 2 - w / 2;
        left = Math.min(Math.max(8, left), Math.max(8, vw - w - 8));
        setPos({ top, left });
    }, [anchor]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onClose();
            }
        };
        const onMouseDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (ref.current?.contains(target) || anchor.contains(target)) return;
            onClose();
        };
        window.addEventListener('keydown', onKey, true);
        document.addEventListener('mousedown', onMouseDown, true);
        return () => {
            window.removeEventListener('keydown', onKey, true);
            document.removeEventListener('mousedown', onMouseDown, true);
        };
    }, [anchor, onClose]);

    const errors = validateDayHours(draft);
    const total = num(draft.hours);
    const sum = num(draft.overtime) + num(draft.night) + num(draft.holiday);

    const field = (label: string, key: keyof DayHoursValue, hint?: string) => (
        <label className={styles.editorField}>
            <span className={styles.editorLabel}>
                {label}
                {hint && <span className={styles.editorHintInline}>{hint}</span>}
            </span>
            <input
                className={styles.editorInput}
                type="number"
                min="0"
                max="24"
                step="0.5"
                value={draft[key]}
                placeholder="0"
                onChange={(e) =>
                    setDraft((prev: DayHoursValue) => ({ ...prev, [key]: e.target.value }))
                }
            />
        </label>
    );

    return createPortal(
        <div
            ref={ref}
            className={styles.editor}
            style={{
                top: pos?.top ?? 0,
                left: pos?.left ?? 0,
                visibility: pos ? 'visible' : 'hidden',
            }}
            role="dialog"
            aria-label={`Часы и доплаты за ${dayLabel}`}
        >
            <div className={styles.editorHeader}>
                <b>{dayLabel}</b>
                <span className={styles.editorType}>{typeLabel}</span>
            </div>

            {field('Всего часов', 'hours')}
            <div className={styles.editorDivider}>Доплаты</div>
            {field('Сверхурочные', 'overtime', 'С')}
            {field('Ночные', 'night', 'Н')}
            {field('Праздничные / выходные', 'holiday', 'П')}

            {errors.length > 0 && (
                <div className={styles.editorErrors} role="alert">
                    {errors.map((msg: string) => (
                        <div key={msg}>{msg}</div>
                    ))}
                </div>
            )}

            <div className={styles.editorActions}>
                <button
                    type="button"
                    className={styles.editorLink}
                    onClick={() =>
                        setDraft((prev: DayHoursValue) => ({
                            ...prev,
                            overtime: '',
                            night: '',
                            holiday: '',
                        }))
                    }
                >
                    Обнулить доплаты
                </button>
                <Button variant="secondary" onClick={onClose}>
                    Отмена
                </Button>
                <Button
                    variant="primary"
                    disabled={errors.length > 0}
                    onClick={() => onApply(draft)}
                >
                    Ок
                </Button>
            </div>
        </div>,
        document.body
    );
}
