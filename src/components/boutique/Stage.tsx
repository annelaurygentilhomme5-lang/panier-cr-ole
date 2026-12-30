import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";

/** The phone-shaped column every screen of the boutique is drawn in; on a computer it stands in the middle. */
export function Stage({ children, ref }: { children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return (
    <main className="bg-background fixed inset-0 flex justify-center select-none">
      <div ref={ref} className="relative h-full w-full max-w-[min(480px,85dvh)] overflow-hidden">
        {children}
      </div>
    </main>
  );
}

/** The element's size in CSS pixels, 0 until the browser has laid it out. */
export function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}
