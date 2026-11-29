import { useState } from 'react';

export default function Img({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState(false);
  return <img src={!src || failed ? '/placeholder.svg' : src} alt={alt} onError={() => setFailed(true)} className={className} loading="lazy" />;
}
