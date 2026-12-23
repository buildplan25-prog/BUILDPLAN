import { useState, type ReactNode } from 'react';

interface AvatarImageProps {
  src?: string | null;
  fallbackSrc?: string | null;
  fallback: ReactNode;
}

export function AvatarImage({ src, fallbackSrc, fallback }: AvatarImageProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const source = [src, fallbackSrc].find((url): url is string => Boolean(url && !failed.includes(url)));
  if (!source) return <>{fallback}</>;
  return (
    <img
      src={source}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover"
      onError={() => setFailed((previous) => [...previous, source])}
    />
  );
}
