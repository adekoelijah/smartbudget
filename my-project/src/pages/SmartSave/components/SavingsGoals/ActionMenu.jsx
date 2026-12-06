import { MoreHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

const ITEM =
  "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-blue-600";

// A "more actions" menu. items: [{ label, icon, onClick? , to?, danger? }]; falsy items are skipped.
// Escape and a click outside close it, and arrow keys move between items.
const ActionMenu = ({ label, items, disabled }) => {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const list = useRef(null);
  const id = useId();
  const visible = items.filter(Boolean);

  useEffect(() => {
    if (!open) return undefined;

    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    list.current?.querySelector("[role=menuitem]")?.focus();

    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const nodes = [...list.current.querySelectorAll("[role=menuitem]")];
      const next = nodes.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1);
      nodes[(next + nodes.length) % nodes.length]?.focus();
    }
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={list}
          id={id}
          role="menu"
          aria-label={label}
          className="absolute bottom-full right-0 z-20 mb-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {visible.map(({ label: text, icon: Icon, onClick, to, danger }) => {
            const className = `${ITEM} ${danger ? "text-red-700 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50"}`;
            const content = (
              <>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {text}
              </>
            );

            return to ? (
              <Link key={text} to={to} role="menuitem" className={className}>
                {content}
              </Link>
            ) : (
              <button
                key={text}
                type="button"
                role="menuitem"
                className={className}
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActionMenu;
