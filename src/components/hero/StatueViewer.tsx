import { useEffect, useRef, useState } from 'react';

// Loads three.js on its own chunk. Without WebGL it says so.
export default function StatueViewer({
  label,
  unavailable,
  className,
}: {
  label: string;
  unavailable: string;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('./mountStatueViewer')
      .then(({ mountStatueViewer }) => mountStatueViewer(node))
      .then(cleanup => {
        if (cancelled) cleanup();
        else dispose = cleanup;
      })
      .catch(error => {
        console.warn('3D statue unavailable.', error);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div className={`relative ${className ?? ''}`}>
      <div
        ref={host}
        role="img"
        aria-label={label}
        tabIndex={0}
        className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      />
      {failed && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-white">
          {unavailable}
        </p>
      )}
    </div>
  );
}
