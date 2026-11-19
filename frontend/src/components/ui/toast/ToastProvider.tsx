import {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import styles from './Toast.module.css';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
    title: string;
    message?: string;
    variant?: ToastVariant;
    duration?: number;
}

interface ToastItem extends ToastOptions {
    id: number;
}

interface ToastContextValue {
    show: (options: ToastOptions) => number;
    dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const idRef = useRef(0);
    const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        const timer = timersRef.current.get(id);
        if (timer) {
            clearTimeout(timer);
            timersRef.current.delete(id);
        }
    }, []);

    const show = useCallback(
        (options: ToastOptions) => {
            const id = ++idRef.current;
            const duration = options.duration ?? 4000;
            setToasts((prev) => [...prev, { ...options, id }]);
            if (duration > 0) {
                const timer = setTimeout(() => dismiss(id), duration);
                timersRef.current.set(id, timer);
            }
            return id;
        },
        [dismiss]
    );

    useEffect(() => {
        return () => {
            timersRef.current.forEach((t) => clearTimeout(t));
            timersRef.current.clear();
        };
    }, []);

    const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className={styles.container} role="region" aria-label="Уведомления">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={[styles.toast, styles[t.variant ?? 'info']].join(' ')}
                        role="status"
                    >
                        <div className={styles.content}>
                            <div className={styles.title}>{t.title}</div>
                            {t.message && <div className={styles.message}>{t.message}</div>}
                        </div>
                        <button
                            type="button"
                            className={styles.close}
                            onClick={() => dismiss(t.id)}
                            aria-label="Закрыть уведомление"
                        >
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
                            </svg>
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
    return ctx;
}
