import { useId } from "react";

// `children` receives the attributes that tie the control to its label and messages.
const Field = ({ label, error, hint, children }) => {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-slate-700">{label}</label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-red-700">{error}</p>}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
};

export default Field;
