import React, { useEffect, useState } from 'react';
import { sanitizeAvatarSrc } from '../../constants/defaultAvatars';

interface SafeAvatarProps {
  name?: string | null;
  src?: string | null;
  className?: string;
  fallbackClassName?: string;
  alt?: string;
}

export const SafeAvatar: React.FC<SafeAvatarProps> = ({
  name,
  src,
  className = 'w-10 h-10 rounded-xl',
  fallbackClassName = 'bg-gradient-to-br from-[#0A5363] to-[#059669] text-white font-black',
  alt,
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeAvatarSrc(src);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (safeSrc && !failed) {
    return (
      <img
        src={safeSrc}
        alt={alt || name || 'প্রোফাইল ছবি'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-cover object-top`}
      />
    );
  }

  const trimmed = (name || 'H').trim();
  const initial = trimmed ? trimmed.charAt(0).toUpperCase() : 'H';

  return (
    <div
      aria-label={alt || name || 'Avatar'}
      className={`${className} ${fallbackClassName} flex items-center justify-center select-none`}
    >
      {initial}
    </div>
  );
};
