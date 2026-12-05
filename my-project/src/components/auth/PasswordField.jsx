import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import Field from "../ui/Field";
import { INPUT } from "../ui/inputStyles";

// Show/hide, and a warning for Caps Lock, the usual reason a correct password is refused.
const PasswordField = ({ label, error, inputRef, ...input }) => {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const readCapsLock = (event) => setCapsLock(Boolean(event.getModifierState?.("CapsLock")));

  return (
    <Field label={label} error={error} hint={capsLock ? "Caps Lock is on." : undefined}>
      {(attributes) => (
        <div className="relative">
          <input
            {...attributes}
            {...input}
            ref={inputRef}
            type={visible ? "text" : "password"}
            maxLength={128}
            autoCapitalize="none"
            spellCheck={false}
            onKeyDown={readCapsLock}
            onKeyUp={readCapsLock}
            onBlur={() => setCapsLock(false)}
            className={`${INPUT} h-12 pr-14`}
          />
          <button
            type="button"
            onClick={() => setVisible((shown) => !shown)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      )}
    </Field>
  );
};

export default PasswordField;
