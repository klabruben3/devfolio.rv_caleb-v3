"use client";

import { X } from "lucide-react";
import { ReactNode,useEffect,useRef } from "react";

type FloatingWindowProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export default function FloatingWindow({
  title,
  children,
  onClose,
}: FloatingWindowProps) {
  const panel=useRef<HTMLDivElement>(null);
  const close=useRef(onClose);
  useEffect(()=>{close.current=onClose},[onClose]);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const container=panel.current;
    const controls=()=>Array.from(container?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a[href],textarea:not(:disabled),[tabindex="0"]')||[]);
    controls()[0]?.focus();
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();close.current();}
      if(e.key==='Tab'){const items=controls(),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
    };
    container?.addEventListener('keydown',key);
    return()=>{container?.removeEventListener('keydown',key);previous?.focus()};
  },[]);
  return (
    <div ref={panel} className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-8 sm:w-[400px] z-70 flex items-center justify-center pointer-events-none" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="pointer-events-auto w-full max-w-[430px] max-h-[85dvh] overflow-y-auto"
        style={{
          background: "#131310",
          border: "1px solid rgba(240,237,230,.08)",
          borderRadius: "2px",
          boxShadow:
            "0 18px 40px rgba(0,0,0,.55), 0 0 0 1px rgba(233,180,76,.04)",
        }}
      >
        {/* title bar */}

        <div
          className="flex items-center justify-between px-3 py-2"
          style={{
            background: "#1a1a17",
            borderBottom: "1px solid rgba(240,237,230,.06)",
          }}
        >
          <span
            style={{
              fontFamily: "JetBrains Mono",
              fontSize: "10px",
              letterSpacing: ".12em",
              color: "#e9b44c",
              textTransform: "uppercase",
            }}
          >
            {title}
          </span>

          <button
            onClick={onClose}
            aria-label={'Close '+title}
            className="transition-opacity hover:opacity-70 cursor-pointer"
          >
            <X size={13} color="#7a7a6a" />
          </button>
        </div>

        {/* content */}

        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
