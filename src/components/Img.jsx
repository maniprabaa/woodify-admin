import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../lib/assets';
import { normalizeImageUrl } from '../lib/imageUrl';

export default function Img({ src, alt = '', className = '' }) {
  const resolved = resolveAssetUrl(normalizeImageUrl(src) || String(src || '').trim());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  return (
    <img
      src={!resolved || failed ? '/placeholder.svg' : resolved}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}
