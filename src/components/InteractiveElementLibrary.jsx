import { useState } from 'react';
import { ImagePlus, Link2, Loader2, Trash2 } from 'lucide-react';
import Img from './Img';
import { resolveAssetUrl } from '../lib/assets';

export default function InteractiveElementLibrary({
  elements = [],
  selectedId,
  onSelect,
  onUpload,
  onAddUrl,
  onDelete,
  uploading = false,
}) {
  const [assetUrl, setAssetUrl] = useState('');

  async function submitUrl(e) {
    e.preventDefault();
    const value = assetUrl.trim();
    if (!value) return;
    const added = await onAddUrl?.(value);
    if (added) setAssetUrl('');
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-bark/60">Element library</p>
        <label className="btn-ghost cursor-pointer text-xs">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
          Upload PNG / SVG / WebP
          <input
            type="file"
            accept="image/png,image/svg+xml,image/webp,.png,.svg,.webp"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload?.(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <form onSubmit={submitUrl} className="flex gap-2">
        <input
          className="input"
          value={assetUrl}
          onChange={(e) => setAssetUrl(e.target.value)}
          placeholder="Or paste an image URL"
          aria-label="Element image URL"
        />
        <button type="submit" className="btn-ghost shrink-0 text-xs" disabled={uploading || !assetUrl.trim()}>
          <Link2 size={14} /> Add URL
        </button>
      </form>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {elements.map((el) => {
          const active = String(el.id) === String(selectedId);
          return (
            <div
              key={el.id}
              className={`relative rounded-2xl border p-3 text-left transition ${active ? 'border-oak bg-honey/20' : 'border-walnut/10 bg-white hover:border-oak/40'}`}
            >
              <button type="button" onClick={() => onSelect?.(el)} className="w-full text-left">
                <div className="grid h-20 place-items-center rounded-xl bg-cream">
                  <Img src={resolveAssetUrl(el.assetUrl)} alt="" className="max-h-16 max-w-full object-contain" />
                </div>
                <p className="mt-2 truncate text-sm font-medium">{el.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-bark/50">{el.isSystem ? 'Library' : 'Custom'} · {el.assetType}</p>
              </button>
              {!el.isSystem ? (
                <button
                  type="button"
                  title={`Delete ${el.name}`}
                  aria-label={`Delete ${el.name}`}
                  onClick={() => onDelete?.(el)}
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-red-700 shadow-sm hover:bg-red-50"
                >
                  <Trash2 size={14} />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
