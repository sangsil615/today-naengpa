export type MascotMood = 'sunny' | 'urgent' | 'cooking' | 'celebrate';

interface FryMascotProps {
  mood?: MascotMood;
  size?: number;
  floating?: boolean;
  className?: string;
}

export function FryMascot({
  mood = 'sunny',
  size = 56,
  floating = false,
  className = '',
}: FryMascotProps) {
  const height = Math.round(size * 0.94);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 70 66"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${floating ? 'animate-float-soft' : ''} ${className}`}
    >
      {/* Egg White Body */}
      <path
        d="M12 34 C8 19, 24 8, 38 11 C53 13, 64 23, 61 38 C58 53, 42 59, 27 56 C14 53, 15 44, 12 34 Z"
        fill="#FFFFFF"
        stroke="#E8D3A2"
        strokeWidth="2"
      />
      {/* Yolk */}
      <circle cx="36" cy="34" r="14.5" fill="#FFCA28" />
      <circle cx="30.5" cy="28.5" r="3" fill="#FFF3B0" />

      {/* Face Expressions */}
      {mood === 'sunny' && (
        <>
          <circle cx="31" cy="34" r="1.9" fill="#4A3B31" />
          <circle cx="41" cy="34" r="1.9" fill="#4A3B31" />
          <path
            d="M33.5 38 Q36 40.8 38.5 38"
            stroke="#4A3B31"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        </>
      )}

      {mood === 'urgent' && (
        <>
          <circle cx="31" cy="34.5" r="2.1" fill="#4A3B31" />
          <circle cx="41" cy="34.5" r="2.1" fill="#4A3B31" />
          <ellipse cx="36" cy="39.5" rx="2.6" ry="2.2" fill="#4A3B31" />
          <path
            d="M55 15 C57 18 57 21 55 22 C53 21 53 18 55 15 Z"
            fill="#7DD3FC"
          />
        </>
      )}

      {mood === 'cooking' && (
        <>
          <path
            d="M29 34 Q31.5 31.5 34 34"
            stroke="#4A3B31"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M38 34 Q40.5 31.5 43 34"
            stroke="#4A3B31"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M33 38.5 Q36 41 39 38.5"
            stroke="#4A3B31"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M25 14 C23 8 30 6 33 10 C36 5 44 7 43 13 C48 13 48 19 43 19 L27 19 C23 19 22 15 25 14 Z"
            fill="#FFFFFF"
            stroke="#E2D2B5"
            strokeWidth="1.6"
          />
        </>
      )}

      {mood === 'celebrate' && (
        <>
          <path
            d="M28.5 33.5 Q31.5 30 34.5 33.5"
            stroke="#4A3B31"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M37.5 33.5 Q40.5 30 43.5 33.5"
            stroke="#4A3B31"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M32 37.5 Q36 42.5 40 37.5"
            stroke="#4A3B31"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="13" cy="14" r="2.6" fill="#FF9A76" />
          <circle cx="59" cy="16" r="2.2" fill="#A5E1C2" />
          <circle cx="57" cy="52" r="2.4" fill="#FFD84D" />
        </>
      )}

      {/* Rosy Cheeks */}
      <ellipse
        cx="26.5"
        cy="37.2"
        rx="2.6"
        ry="1.4"
        fill="#FF8A80"
        fillOpacity="0.72"
      />
      <ellipse
        cx="45.5"
        cy="37.2"
        rx="2.6"
        ry="1.4"
        fill="#FF8A80"
        fillOpacity="0.72"
      />
    </svg>
  );
}
