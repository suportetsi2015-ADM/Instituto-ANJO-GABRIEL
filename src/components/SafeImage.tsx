
import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assets';
import { BrandMark } from './BrandMark';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  fallbackTitle,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  const normalizedSrc = resolveAssetUrl(src);

  useEffect(() => {
    setHasError(false);
  }, [normalizedSrc]);

  if (hasError || !normalizedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F7F9] via-[#E9F3FA] to-[#E5F7F6] text-[#102B70] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BrandMark className="w-12 h-12 mb-3 opacity-80" />
        {fallbackTitle && (
          <p className="text-sm font-medium text-[#102B70]/80">
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
