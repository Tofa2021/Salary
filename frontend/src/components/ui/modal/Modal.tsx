import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './Modal.module.css';

export interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    footer?: ReactNode;
    children: ReactNode;
    closeOnOverlayClick?: boolean;
    closeOnEsc?: boolean;
}

export function Modal({
    open,
    onClose,
    title,
    size = 'md',
    footer,
    children,
    closeOnOverlayClick = true,
    closeOnEsc = true,
}: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open || !closeOnEsc) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, closeOnEsc, onClose]);

    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    useEffect(() => {
        if (open) dialogRef.current?.focus();
    }, [open]);

    if (!open) return null;

    return createPortal(
        <div
            className={styles.overlay}
            onMouseDown={(e) => {
                if (closeOnOverlayClick && e.target === e.currentTarget) onClose();
            }}
            role="presentation"
        >
            <div
                ref={dialogRef}
                className={[
                    styles.dialog,
                    styles[`size${size.charAt(0).toUpperCase() + size.slice(1)}`],
                ]
                    .filter(Boolean)
                    .join(' ')}
                role="dialog"
                aria-modal="true"
                tabIndex={-1}
            >
                <div className={styles.header}>
                    {title && <h3 className={styles.title}>{title}</h3>}
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Закрыть"
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
                <div className={styles.body}>{children}</div>
                {footer && <div className={styles.footer}>{footer}</div>}
            </div>
        </div>,
        document.body
    );
}
