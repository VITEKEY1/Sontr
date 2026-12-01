import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

interface GameImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export const GameImage: React.FC<GameImageProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  fallbackLabel,
  eager = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF1E4] to-[#DCE7D2] text-[#2F5233] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 mb-1.5 opacity-80" />
        <span className="text-xs font-medium text-center px-3">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EAF1E4] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
};
