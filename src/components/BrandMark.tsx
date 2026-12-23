interface BrandMarkProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function BrandMark({ variant = 'light', className = 'w-9 h-9' }: BrandMarkProps) {
  const wingPrimary = variant === 'dark' ? '#FFFFFF' : '#1686CF';
  const wingSecondary = '#72DCD8';
  const haloColor = '#D6B65D';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Auréola dourada suave */}
      <ellipse
        cx="24"
        cy="11.5"
        rx="8"
        ry="2.6"
        stroke={haloColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Asa esquerda — camada principal */}
      <path
        d="M22.5 34.5C15.8 33.8 8.6 28.4 6.5 18.8C12.2 19.6 17.1 22.8 20.8 27.6"
        stroke={wingPrimary}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Asa esquerda — pena interna turquesa */}
      <path
        d="M22 36C16.2 35.8 11.4 33 8.8 27.8C13.6 28.1 17.7 30.2 21 33.5"
        stroke={wingSecondary}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Asa direita — camada principal */}
      <path
        d="M25.5 34.5C32.2 33.8 39.4 28.4 41.5 18.8C35.8 19.6 30.9 22.8 27.2 27.6"
        stroke={wingPrimary}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Asa direita — pena interna turquesa */}
      <path
        d="M26 36C31.8 35.8 36.6 33 39.2 27.8C34.4 28.1 30.3 30.2 27 33.5"
        stroke={wingSecondary}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Núcleo central suave */}
      <path
        d="M24 20.5V37.5"
        stroke={haloColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
