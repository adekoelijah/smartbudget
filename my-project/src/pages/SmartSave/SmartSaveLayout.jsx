import { Outlet } from "react-router-dom";

import useStatement from "../../hooks/useStatement";
import SmartSaveHeader from "./components/SmartSaveHeader";

/* =========================================================
   SMARTSAVE LAYOUT
   ---------------------------------------------------------
   Shared shell for every SmartSave route.

   The header remains mounted while the child page changes.
========================================================= */

const SmartSaveLayout = () => {
  // Held here so an uploaded statement survives a visit to the plans page.
  const statement = useStatement();

  return (
    <div
      className="
        min-h-screen
        bg-slate-50
      "
    >
      {/* =====================================================
          PERSISTENT SMARTSAVE NAVIGATION
      ===================================================== */}

      <header
        className="
          top-16 lg:top-0 z-30 sticky
          w-full
        "
      >
        <SmartSaveHeader />
      </header>

      {/* =====================================================
          CURRENT SMARTSAVE PAGE
      ===================================================== */}

      <main
        className="
          w-full
        "
      >
        <Outlet context={statement} />
      </main>
    </div>
  );
};

export default SmartSaveLayout;