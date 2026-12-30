import { useEffect, useRef, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  labelledBy: string;
  onClose?: () => void;
  dismissible?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Thin wrapper over the native <dialog> element with showModal().
 * The browser provides focus containment, inert background, top-layer
 * rendering and Esc handling; we only keep React state in sync.
 */
export function Modal({ open, labelledBy, onClose, dismissible = false, className, style, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        // showModal() focuses the first focusable element by default; prefer
        // the explicitly marked primary action when one exists.
        const primary = dialog.querySelector<HTMLElement>('[data-autofocus]');
        primary?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    // React synthetic events bubble through the component tree (even across
    // portals); stop here so a nested confirm dialog never dismisses its host.
    event.stopPropagation();
    if (!dismissible) {
      event.preventDefault();
      return;
    }
    // Keep the DOM and React state in sync: ask the parent to close, which
    // flips `open` and lets the effect call dialog.close().
    event.preventDefault();
    onClose?.();
  };

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.stopPropagation();
    if (open && dismissible) onClose?.();
  };

  // D-27: Android hardware back closes dismissible dialogs (native.ts dispatches this event).
  useEffect(() => {
    if (!open) return;
    const onNativeBack = () => {
      if (dismissible) onClose?.();
    };
    window.addEventListener('duskhollow:native-back', onNativeBack);
    return () => window.removeEventListener('duskhollow:native-back', onNativeBack);
  }, [open, dismissible, onClose]);

  // Render into <body> so a modal opened from inside another modal (e.g. a
  // confirm dialog inside the pause screen) is a sibling in the DOM rather
  // than a nested <dialog>: closing a nested dialog also closes its ancestor
  // dialog in Chromium, which would dismiss the pause screen unexpectedly.
  const dialog = (
    <dialog
      ref={ref}
      className={`modal${className ? ` ${className}` : ''}`}
      style={style}
      aria-labelledby={labelledBy}
      onCancel={handleCancel}
      onClose={handleClose}
    >
      {open ? <div className="modal__inner">{children}</div> : null}
    </dialog>
  );

  if (typeof document === 'undefined') return dialog;
  return createPortal(dialog, document.body);
}
