import { EyeOff, FileUp, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";

import { BUTTON } from "../../../../components/ui/buttonStyles";

const PROMISES = [
  { icon: Trash2, title: "The file is not kept", text: "It is read in memory and discarded, and so is a PDF password." },
  { icon: EyeOff, title: "Long numbers are hidden", text: "Account, card and phone numbers are masked." },
  { icon: ShieldCheck, title: "You decide what is saved", text: "Nothing is recorded until you import it." },
];

const UploadPanel = ({ busy, onFile, onUseRecords }) => {
  const [over, setOver] = useState(false);

  const drop = (event) => {
    event.preventDefault();
    setOver(false);
    if (!busy) onFile(event.dataTransfer.files[0]);
  };

  return (
    <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] items-start gap-4">
      <section
        aria-labelledby="upload-title"
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={`rounded-3xl border-2 border-dashed bg-white px-6 py-10 text-center ${over ? "border-blue-600 bg-blue-50" : "border-slate-300"}`}
      >
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          {busy ? <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" /> : <FileUp className="h-7 w-7" aria-hidden="true" />}
        </span>
        <h2 id="upload-title" className="mt-5 text-xl font-bold text-slate-950">Upload a bank statement</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          PDF, Excel (.xlsx) or CSV, up to 4 MB. Naira accounts only. Three months or more gives a better estimate.
        </p>

        <label className={`${BUTTON.primary} mt-6 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600 ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "Reading your statement…" : "Choose a file"}
          <input
            type="file"
            accept=".pdf,.csv,.xlsx,.txt"
            disabled={busy}
            className="sr-only"
            onChange={(event) => {
              onFile(event.target.files[0]);
              // Choosing the same file again must still do something.
              event.target.value = "";
            }}
          />
        </label>
        <p className="mt-3 text-xs text-slate-500">or drag the file here</p>
        <p className="mt-6">
          <button type="button" onClick={onUseRecords} disabled={busy} className={BUTTON.secondary}>
            Use my recorded transactions instead
          </button>
        </p>
      </section>

      <section aria-labelledby="privacy-title" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 id="privacy-title" className="text-lg font-bold text-slate-950">What happens to your statement</h2>
        <ul className="mt-4 space-y-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
              <p className="text-sm leading-6 text-slate-600"><strong className="block text-slate-950">{title}</strong>{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          In your banking app, look for “Account statement”. Excel and CSV are read most reliably; a PDF must be the bank’s own file, not a scan or photo. We never ask for your bank login or PIN.
        </p>
      </section>
    </div>
  );
};

export default UploadPanel;
