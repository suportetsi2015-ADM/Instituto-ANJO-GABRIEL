import { buildWhatsAppUrl } from '../data/instituteConfig';

interface WhatsAppFloatingButtonProps {
  whatsappNumber: string;
  defaultMessage: string;
}

export function WhatsAppFloatingButton({
  whatsappNumber,
  defaultMessage,
}: WhatsAppFloatingButtonProps) {
  return (
    <a
      href={buildWhatsAppUrl(defaultMessage, whatsappNumber)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com o Anjo Gabriel pelo WhatsApp"
      title="WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-transform duration-150 hover:scale-105"
    >
      {/* Ícone oficial do WhatsApp */}
      <svg
        viewBox="0 0 48 48"
        xmlns="http://www.w3.org/2000/svg"
        className="h-14 w-14 drop-shadow-md"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="24" fill="#25D366" />
        <path
          fill="#FFFFFF"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M34.62 13.38C31.78 10.54 28.01 8.97 24 8.97C15.72 8.97 8.98 15.71 8.98 23.99C8.98 26.64 9.67 29.22 10.99 31.5L8.85 39.3L16.84 37.21C19.04 38.41 21.5 39.04 24 39.04H24.01C32.28 39.04 39.02 32.3 39.02 24.02C39.02 20 37.46 16.22 34.62 13.38ZM24 36.5C21.76 36.5 19.56 35.9 17.64 34.76L17.18 34.49L12.44 35.73L13.7 31.11L13.41 30.63C12.16 28.65 11.5 26.35 11.5 23.99C11.5 17.1 17.11 11.5 24 11.5C27.34 11.5 30.48 12.8 32.84 15.16C35.2 17.52 36.5 20.66 36.5 24C36.5 30.9 30.9 36.5 24 36.5ZM30.86 27.14C30.49 26.95 28.64 26.04 28.29 25.92C27.95 25.79 27.7 25.73 27.45 26.1C27.2 26.48 26.48 27.32 26.26 27.57C26.04 27.82 25.82 27.85 25.45 27.67C25.07 27.48 23.87 27.08 22.44 25.81C21.33 24.82 20.58 23.59 20.36 23.22C20.14 22.84 20.34 22.64 20.52 22.45C20.69 22.28 20.9 22.01 21.09 21.79C21.28 21.57 21.34 21.42 21.46 21.17C21.59 20.92 21.53 20.7 21.43 20.51C21.34 20.32 20.59 18.47 20.27 17.72C19.97 16.99 19.66 17.09 19.43 17.08C19.21 17.07 18.96 17.07 18.71 17.07C18.46 17.07 18.06 17.16 17.71 17.54C17.37 17.91 16.4 18.82 16.4 20.67C16.4 22.52 17.74 24.3 17.93 24.55C18.12 24.8 20.58 28.6 24.35 30.23C25.25 30.62 25.95 30.85 26.49 31.02C27.39 31.31 28.21 31.27 28.86 31.17C29.58 31.06 31.08 30.26 31.39 29.38C31.7 28.5 31.7 27.75 31.61 27.59C31.52 27.43 31.24 27.33 30.86 27.14Z"
        />
      </svg>
    </a>
  );
}
