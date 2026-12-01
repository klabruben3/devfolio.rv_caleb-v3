"use client";

import { CSSProperties, Dispatch, SetStateAction, useEffect, useRef } from "react";

interface TypeProp {
  className: string;
  setIsTyping?: Dispatch<SetStateAction<boolean>>;
  delay?: number;
  elementType?: React.ElementType;
  text: string;
  style?: CSSProperties;
}

export default function TypeFast({
  text,
  className,
  setIsTyping,
  delay = 200,
  elementType: Element = "span",
  style,
}: TypeProp) {
  const wrapperRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){wrapper.textContent=text;queueMicrotask(()=>setIsTyping?.(false));return;}

    wrapper.textContent = "";
    let cancelled = false;

    const type = async () => {
      for (const char of text) {
        if (cancelled) return;
        wrapper.textContent += char;

        const offset =
          char == "," || char == ";" || char == "." ? delay * 5 : 0;
        await new Promise((res) => setTimeout(res, delay + offset));
      }

      if (setIsTyping) setIsTyping(false);
    };

    type();

    return () => {
      cancelled = true;
      if (setIsTyping) setIsTyping(true);
    };
  }, [text,delay,setIsTyping]);

  return (
    <Element className={className} style={style} ref={wrapperRef}>
      {text}
    </Element>
  );
}
