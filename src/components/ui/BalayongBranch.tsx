// A branch of balayong (Cassia javanica), Puerto Princesa's city tree, in
// bloom. Rendered from the Blender model in scripts/blender/balayong.py.
export default function BalayongBranch({ className }: { className?: string }) {
  return (
    <img
      src="/balayong/branch.webp"
      alt=""
      width={1200}
      height={900}
      decoding="async"
      aria-hidden="true"
      className={`h-auto ${className ?? ''}`}
    />
  );
}
