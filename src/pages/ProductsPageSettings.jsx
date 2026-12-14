import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Save, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import Img from '../components/Img';
import CmsLivePreview, { DeviceToggle, PanelToggle } from '../components/CmsLivePreview';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const PREVIEW_URL = `${SITE_URL}/preview/products`;

function ImageField({ label, value, onChange, hint }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await api.upload(file);
      onChange(url);
      toast.success('Image uploaded — preview updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium text-bark/80">{label}</span>
      <div className="flex flex-wrap items-start gap-3">
        {value ? (
          <Img src={value} className="h-20 w-20 rounded-xl object-cover ring-1 ring-walnut/10" />
        ) : (
          <span className="grid h-20 w-20 place-items-center rounded-xl border border-dashed border-walnut/20 text-bark/40 text-xs">No image</span>
        )}
        <div className="min-w-[180px] flex-1 space-y-2">
          <input value={value || ''} onChange={(e) => onChange(e.target.value)} className="input" placeholder="Image URL" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost text-xs">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className="btn-ghost text-xs text-red-700">Remove</button>
            )}
          </div>
          {hint && <p className="text-xs text-bark/50">{hint}</p>}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
    </label>
  );
}

function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-bark/80">{label}</span>
      {children}
    </label>
  );
}

export default function ProductsPageSettings() {
  const [draft, setDraft] = useState(null);
  const [published, setPublished] = useState(null);
  const [hasUnpublishedChanges, setDirtyRemote] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [isLocalDirty, setIsLocalDirty] = useState(false);
  const [device, setDevice] = useState('desktop');
  const [panel, setPanel] = useState('split');
  const [previewReady, setPreviewReady] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    api
      .get('/products-page/admin')
      .then((data) => {
        setDraft(data.draft || { hero: data.hero });
        setPublished(data.published || data.draft);
        setDirtyRemote(Boolean(data.hasUnpublishedChanges));
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const setHero = (patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, hero: { ...d.hero, ...patch } }));
  };

  async function saveDraft() {
    setSaving(true);
    try {
      const saved = await api.put('/products-page/admin/draft', draft);
      setDraft(saved.draft || draft);
      setPublished(saved.published);
      setDirtyRemote(Boolean(saved.hasUnpublishedChanges));
      setIsLocalDirty(false);
      toast.success('Draft saved — public products page unchanged');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    try {
      await api.put('/products-page/admin/draft', draft);
      const res = await api.post('/products-page/admin/publish');
      setDraft(res.draft);
      setPublished(res.published);
      setDirtyRemote(false);
      setIsLocalDirty(false);
      toast.success('Published — live products page hero updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  }

  if (loading || !draft) {
    return (
      <div className="grid place-items-center py-24">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-oak/20 border-t-oak" />
      </div>
    );
  }

  const hero = draft.hero || {};
  const statusLabel = isLocalDirty || hasUnpublishedChanges ? 'Unpublished draft changes' : 'In sync with live site';
  const showEditor = panel === 'split' || panel === 'editor';
  const showPreview = panel === 'split' || panel === 'preview';

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-walnut/10 bg-cream px-4 py-3">
        <div>
          <p className="eyebrow text-oak">Products Listing</p>
          <h1 className="font-serif text-2xl md:text-3xl">Visual editor</h1>
          <p className="text-xs text-bark/60">
            {statusLabel}
            {published?.hero?.eyebrow ? ` · Live: “${published.hero.eyebrow}”` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PanelToggle panel={panel} onChange={setPanel} />
          <DeviceToggle device={device} onChange={setDevice} />
          <button type="button" onClick={saveDraft} disabled={saving} className="btn-ghost text-sm">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save Draft
          </button>
          <button type="button" onClick={publish} disabled={publishing} className="btn-primary text-sm">
            {publishing ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />} Publish
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(320px,2fr)_minmax(0,3fr)]">
        {showEditor && (
          <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
            <section className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl">Hero section</h2>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={hero.enabled !== false}
                    onChange={(e) => setHero({ enabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <Field label="Eyebrow">
                <input className="input" value={hero.eyebrow || ''} onChange={(e) => setHero({ eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading (use a new line for a second line)">
                <textarea className="input min-h-[88px]" value={hero.heading || ''} onChange={(e) => setHero({ heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[110px]" value={hero.description || ''} onChange={(e) => setHero({ description: e.target.value })} />
              </Field>
              <ImageField
                label="Background image"
                value={hero.image || ''}
                onChange={(url) => setHero({ image: url })}
                hint="Use genuine Woodify photography. Leave empty for a solid walnut hero."
              />
              <Field label="Image alt text">
                <input className="input" value={hero.imageAlt || ''} onChange={(e) => setHero({ imageAlt: e.target.value })} />
              </Field>
              <Field label={`Overlay strength (${Math.round((hero.overlayOpacity ?? 0.55) * 100)}%)`}>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={hero.overlayOpacity ?? 0.55}
                  onChange={(e) => setHero({ overlayOpacity: Number(e.target.value) })}
                  className="w-full accent-oak"
                />
              </Field>
            </section>
            <p className="text-xs text-bark/50">
              Catalogue cards come from Products & Categories. Edits here update the preview instantly without publishing.
            </p>
          </div>
        )}

        {showPreview && (
          <CmsLivePreview
            previewUrl={PREVIEW_URL}
            draft={draft}
            messageType="woodify-products-page-draft"
            title="Products page preview"
            device={device}
            onDeviceChange={setDevice}
            ready={previewReady}
            onReadyChange={setPreviewReady}
            iframeRef={iframeRef}
          />
        )}
      </div>
    </div>
  );
}
