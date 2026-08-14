"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type MobileNavContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const MobileNavContext = createContext<MobileNavContextValue | null>(null);

// El botón de hamburguesa (Header) y el panel deslizable (Sidebar) son
// hermanos en cada página, no padre-hijo — necesitan un estado compartido
// más arriba. Este provider vive una sola vez en el layout raíz en vez de
// repetirse por página.
export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <MobileNavContext.Provider value={{ open, setOpen }}>
      {children}
    </MobileNavContext.Provider>
  );
}

export function useMobileNav() {
  const ctx = useContext(MobileNavContext);
  if (!ctx) {
    throw new Error("useMobileNav debe usarse dentro de MobileNavProvider");
  }
  return ctx;
}
