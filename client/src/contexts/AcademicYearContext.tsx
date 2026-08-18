import React, { createContext, useContext, useState, type ReactNode } from "react";

type AcademicYearContextValue = {
  academicYearId: number | null;
  setAcademicYearId: (academicYearId: number | null) => void;
};

const fallbackContext: AcademicYearContextValue = { academicYearId: null, setAcademicYearId: () => undefined };
const AcademicYearContext = createContext<AcademicYearContextValue>(fallbackContext);
const storageKey = "darul-ulum-active-academic-year";

export function AcademicYearProvider({ children }: { children: ReactNode }) {
  const [academicYearId, updateAcademicYearId] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const saved = Number(window.localStorage.getItem(storageKey));
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  });

  function setAcademicYearId(nextAcademicYearId: number | null) {
    updateAcademicYearId(nextAcademicYearId);
    if (typeof window === "undefined") return;
    if (nextAcademicYearId) window.localStorage.setItem(storageKey, String(nextAcademicYearId));
    else window.localStorage.removeItem(storageKey);
  }

  return <AcademicYearContext.Provider value={{ academicYearId, setAcademicYearId }}>{children}</AcademicYearContext.Provider>;
}

export function useAcademicYear() {
  return useContext(AcademicYearContext);
}
