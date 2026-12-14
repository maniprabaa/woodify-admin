import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Monitor, RefreshCw, Smartphone, Tablet } from 'lucide-react';

export const PREVIEW_DEVICES = {
  desktop: { label: 'Desktop', width: '100%', icon: Monitor },
  tablet: { label: 'Tablet', width: 768, icon: Tablet },
  mobile: { label: 'Mobile', width: 390, icon: Smartphone },
};

/**
 * Shared iframe live-preview panel for CMS editors.
 * Parent pushes draft via postMessage once the iframe reports woodify-preview-ready.
 */
export default function CmsLivePreview({
  previewUrl,
  draft,
  messageType,
  title = 'Live preview',
  device,
  onDeviceChange,
  ready,
  onReadyChange,
  iframeRef: externalRef,
}) {
  const localRef = useRef(null);
  const iframeRef = externalRef || localRef;
  const [previewKey, setPreviewKey] = useState(0);

  const pushPreview = (nextDraft) => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !nextDraft || !messageType) return;
    win.postMessage({ type: messageType, draft: nextDraft }, '*');
  };

  useEffect(() => {
    if (!draft || !ready) return;
    pushPreview(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, ready, messageType]);

  useEffect(() => {
    function onMessage(e) {
      if (e.data?.type === 'woodify-preview-ready') {
        onReadyChange?.(true);
        if (draft) pushPreview(draft);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, messageType]);

  const deviceWidth = PREVIEW_DEVICES[device]?.width ?? '100%';

  const status = useMemo(() => (ready ? 'Synced' : 'Loading…'), [ready]);

  function refresh() {
    onReadyChange?.(false);
    setPreviewKey((k) => k + 1);
  }

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-walnut/10 bg-walnut/5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-walnut/10 bg-cream/80 px-4 py-2 text-xs text-bark/60">
        <span>
          {title} · {PREVIEW_DEVICES[device]?.label || 'Desktop'}
        </span>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 ${ready ? 'bg-moss/15 text-moss' : 'bg-honey/40 text-bark'}`}>{status}</span>
          <button type="button" onClick={refresh} className="btn-ghost px-2 py-1" title="Refresh preview">
            <RefreshCw size={14} />
          </button>
          <a href={previewUrl} target="_blank" rel="noreferrer" className="btn-ghost px-2 py-1" title="Open preview tab">
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3 md:p-4">
        <div
          className="h-full overflow-hidden rounded-xl bg-cream shadow-xl ring-1 ring-walnut/10 transition-all"
          style={{ width: deviceWidth, maxWidth: '100%' }}
        >
          <iframe
            key={previewKey}
            ref={iframeRef}
            title={title}
            src={previewUrl}
            className="h-full min-h-[70vh] w-full border-0 bg-cream"
            onLoad={() => {
              setTimeout(() => draft && pushPreview(draft), 200);
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function DeviceToggle({ device, onChange }) {
  return (
    <div className="hidden rounded-full border border-walnut/15 p-1 sm:flex">
      {Object.entries(PREVIEW_DEVICES).map(([key, d]) => (
        <button
          key={key}
          type="button"
          title={d.label}
          onClick={() => onChange(key)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
            device === key ? 'bg-walnut text-cream' : 'text-bark/70 hover:bg-sand'
          }`}
        >
          <d.icon size={14} /> {d.label}
        </button>
      ))}
    </div>
  );
}

export function PanelToggle({ panel, onChange }) {
  return (
    <div className="flex rounded-full border border-walnut/15 p-1 lg:hidden">
      {[['editor', 'Editor'], ['preview', 'Preview'], ['split', 'Both']].map(([k, l]) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${panel === k ? 'bg-walnut text-cream' : 'text-bark/70'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
