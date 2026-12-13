// ServerFormModal (evolved from the host's ui/molecules/ServerFormModal.tsx).
// Not part of the shared ctx.ui kit, so it lives in the plugin and takes the
// kit pieces it needs via the `ui` prop. It is the calendar's form sheet:
// titled header, scrolling body, pinned action bar, Escape / backdrop close,
// and a Tab trap.

import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
// Portal via the local host-compat shim: the host shares only
// react-dom/client, whose React 19 entry no longer carries createPortal.
import { createPortal } from "./vendor/react-dom-compat.js";
import type { PluginContext } from "@companion-lab/plugin";
import type { ReactNode } from "react";

type Props = {
  ui: PluginContext["ui"];
  title: string;
  /** One line under the title: a live summary of what is being edited. */
  subtitle?: string;
  /** A glyph shown in the header badge. */
  icon?: ReactNode;
  busy?: boolean;
  canSave: boolean;
  saveLabel?: string;
  onSave: () => void;
  onClose: () => void;
  children: ReactNode;
  /** Optional destructive action (e.g. Delete), pinned left of the rest. */
  danger?: ReactNode;
};

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function ServerFormModal({
  ui,
  title,
  subtitle,
  icon,
  busy,
  canSave,
  saveLabel = "Add server",
  onSave,
  onClose,
  children,
  danger,
}: Props) {
  const { Button } = ui;
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  // The window listener outlives any render: read the latest callbacks
  // through refs instead of re-subscribing on every one.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Keep Tab inside the dialog. */
  const trapTab = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const focusable = cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="modal-card cal-sheet"
        onKeyDown={trapTab}
      >
        <header className="cal-sheet-head">
          <div className="cal-sheet-heading">
            {icon && <span className="cal-sheet-icon">{icon}</span>}
            <div className="cal-sheet-titles">
              <h2 id={titleId} className="cal-sheet-title">{title}</h2>
              {subtitle && <p className="cal-sheet-sub">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            className="modal-x"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </header>

        <div className="cal-sheet-body">{children}</div>

        <footer className="cal-sheet-foot">
          {danger}
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSave} disabled={busy || !canSave}>
            {busy ? "Saving…" : saveLabel}
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
