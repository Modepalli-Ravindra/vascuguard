export default function VascuGuardLogo({ size = 28, showText = true }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M16 3.5L6.5 7.2V15.4C6.5 21.6 10.55 26.95 16 28.75C21.45 26.95 25.5 21.6 25.5 15.4V7.2L16 3.5Z"
          stroke="#BE9C83"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#1E1916"
        />
        <path
          d="M9.5 16.5H12.4L14.1 12.2L16.3 20.2L18.4 14.4L19.8 16.5H22.5"
          stroke="#AB764B"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span
          className="font-serif-display"
          style={{
            fontWeight: 600,
            fontSize: 19,
            letterSpacing: "-0.02em",
            color: "var(--text-primary)",
          }}
        >
          VascuGuard
        </span>
      )}
    </div>
  );
}
