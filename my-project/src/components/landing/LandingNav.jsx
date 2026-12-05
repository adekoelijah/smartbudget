import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { NAV_LINKS } from "./content";
import { Logo } from "./parts";
import { CTA_STYLE, LINK } from "./styles";

const ITEM = `flex min-h-10 items-center px-3 text-sm font-semibold text-slate-600 hover:text-slate-950 ${LINK}`;

const LandingNav = () => {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);

  const sections = NAV_LINKS.map(({ id, label }) => (
    <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className={ITEM}>{label}</a>
  ));
  const account = isAuthenticated ? (
    <Link to="/app" className={CTA_STYLE.primary}>Open your account</Link>
  ) : (
    <>
      <Link to="/login" className={ITEM}>Log in</Link>
      <Link to="/signup" className={CTA_STYLE.primary}>Create free account</Link>
    </>
  );

  return (
    <header onKeyDown={(event) => event.key === "Escape" && setOpen(false)} className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <div className="hidden items-center lg:flex">{sections}</div>
        <div className="hidden items-center gap-2 lg:flex">{account}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className={`flex h-11 w-11 items-center justify-center text-slate-900 lg:hidden ${LINK}`}
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </nav>
      {open && (
        <div id="landing-menu" className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-slate-200 px-5 py-4 lg:hidden">
          {sections}
          {account}
        </div>
      )}
    </header>
  );
};

export default LandingNav;
