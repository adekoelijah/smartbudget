const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ProgressRing = ({ value, label, className, trackClassName, barClassName, textClassName }) => {
  const percent = Math.floor(Math.min(100, Math.max(0, value || 0)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`relative shrink-0 ${className}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="10" className={trackClassName} />
        {/* A round cap would draw a dot at 0%, so the arc is omitted there. */}
        {percent > 0 && (
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
            className={`transition-[stroke-dashoffset] duration-700 ${barClassName}`}
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center font-extrabold ${textClassName}`}
      >
        {percent}%
      </span>
    </div>
  );
};

export default ProgressRing;
