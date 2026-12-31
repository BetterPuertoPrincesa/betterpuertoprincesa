import { useEffect, useRef, useState } from 'react';
import BalayongBranch from '../ui/BalayongBranch';

// Backdrop of the home hero. A still of the branch shows at once, and stays
// for anyone who asks for reduced motion or data saving, or has no WebGL. Otherwise three.js
// loads on its own chunk and takes over.
export default function BalayongStage() {
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const node = host.current;
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    if (
      !node ||
      connection?.saveData ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const statue = node
      .closest('section')
      ?.querySelector<HTMLElement>('[data-hero-statue]');
    // Hide the flat artwork only while this scene is drawing the 3D one.
    const onReady = (hasStatue: boolean) => {
      if (cancelled) return;
      setLive(true);
      if (statue && hasStatue) statue.dataset.live = 'true';
    };

    import('./balayongScene')
      .then(({ mountBalayong }) => mountBalayong(node, onReady))
      .then(cleanup => {
        if (cancelled) cleanup();
        else dispose = cleanup;
      })
      .catch(error => {
        console.warn('3D hero unavailable, showing the still image.', error);
        setLive(false);
      });

    return () => {
      cancelled = true;
      dispose?.();
      delete statue?.dataset.live;
      setLive(false);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {!live && (
        <BalayongBranch className="absolute -right-16 -top-6 w-[26rem] opacity-60 sm:w-[34rem] lg:-right-4 lg:w-[42rem] lg:opacity-100" />
      )}
      <div ref={host} className="absolute inset-0 opacity-60 lg:opacity-100" />
    </div>
  );
}
