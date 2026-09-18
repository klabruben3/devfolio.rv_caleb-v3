"use client";
import { createContext, ReactNode, useContext } from "react";
import { Section } from "./types";
import { usePathname } from "next/navigation";

const SectionContext = createContext<Section | undefined>(undefined);

function SectionContextProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const section =
    pathname === "/" ? "intro" : (pathname.replace("/", "") as Section);

  return (
    <SectionContext.Provider value={section}>
      {children}
    </SectionContext.Provider>
  );
}

function useSection() {
  const section = useContext(SectionContext);
  if (!section) {
    throw new Error("useSection cannot be used out the Section provider.");
  }

  return section;
}

export { SectionContextProvider, useSection };
