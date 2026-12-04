// app/components/webgl/MercuryPoster.tsx

export default function MercuryPoster() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-canvas rtl:-scale-x-100"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(118deg, var(--canvas) 22%, color-mix(in srgb, var(--plate) 82%, var(--seam) 18%) 56%, color-mix(in srgb, var(--plate) 62%, var(--canvas) 38%) 78%, var(--canvas) 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-90"
        style={{
          backgroundImage: [
            "linear-gradient(126deg, transparent 42%, color-mix(in srgb, var(--seam) 26%, transparent) 53%, color-mix(in srgb, var(--ink) 14%, transparent) 57.5%, color-mix(in srgb, var(--volt) 9%, transparent) 58.6%, color-mix(in srgb, var(--seam) 18%, transparent) 63%, transparent 74%)",
            "linear-gradient(108deg, transparent 56%, color-mix(in srgb, var(--plate) 75%, var(--seam) 25%) 68%, color-mix(in srgb, var(--ink) 8%, transparent) 72%, transparent 82%)",
          ].join(", "),
          maskImage:
            "linear-gradient(90deg, transparent 0%, transparent 18%, black 58%, black 100%)",
          WebkitMaskImage:
            "linear-gradient(90deg, transparent 0%, transparent 18%, black 58%, black 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            "repeating-linear-gradient(11deg, transparent 0px, transparent 2px, color-mix(in srgb, var(--ink) 2.5%, transparent) 2px, color-mix(in srgb, var(--ink) 2.5%, transparent) 3px)",
          maskImage:
            "linear-gradient(90deg, transparent 0%, transparent 20%, black 60%, black 100%)",
          WebkitMaskImage:
            "linear-gradient(90deg, transparent 0%, transparent 20%, black 60%, black 100%)",
        }}
      />
      <div className="absolute inset-0 kiln-grain opacity-80" />
    </div>
  );
}
