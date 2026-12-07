import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { registerBackHandler } from '../../hooks/useAndroidBack';
import { cn } from '../../utils/cn';
import { Button } from './Button';
import { Icon } from './Icon';

interface DialogProps {
  title: string;
  description?: string;
  children?: ReactNode;
  onClose: () => void;
}

export function Dialog({ title, description, children, onClose }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const unregisterBack = registerBackHandler(onClose);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      unregisterBack();
      document.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
      restoreRef.current?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-5">
      <div className="absolute inset-0 animate-fade-in bg-[#0B0B12]/55" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full max-w-sm animate-fade-in rounded-3xl bg-surface p-5 shadow-lift outline-none"
      >
        <h2 className="text-lg font-extrabold">{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog title={title} description={description} onClose={onClose}>
      <div className="mt-5 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? 'danger' : 'primary'}
          className={cn('flex-1', destructive && 'bg-bad text-white hover:bg-bad/90')}
          onClick={onConfirm}
          disabled={busy}
        >
          {destructive && <Icon name="trash" size={16} />}
          {busy ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
