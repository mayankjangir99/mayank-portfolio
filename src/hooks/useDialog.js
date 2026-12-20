/**
 * Dialog open/close state with trigger ref so focus returns cleanly on close.
 */
import { useState, useCallback, useRef } from 'react';

export function useDialog() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);

  const openDialog = useCallback((triggerEl = null) => {
    triggerRef.current = triggerEl || document.activeElement;
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setOpen(false);
    const el = triggerRef.current;
    if (el && typeof el.focus === 'function') {
      requestAnimationFrame(() => el.focus());
    }
  }, []);

  return { open, openDialog, closeDialog, triggerRef };
}
