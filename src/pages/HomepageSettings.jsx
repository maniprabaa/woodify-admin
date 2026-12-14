import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink, ImagePlus, Loader2, Monitor, RefreshCw, Save, Smartphone, Tablet, UploadCloud,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import Img from '../components/Img';
import { previewUrl } from '../lib/site';

const DEVICES = {
  desktop: { label: 'Desktop', width: '100%', icon: Monitor },
  tablet: { label: 'Tablet', width: 768, icon: Tablet },
  mobile: { label: 'Mobile', width: 390, icon: Smartphone },
};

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

function SectionCard({ title, children, enabled, onToggle }) {
  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{title}</h2>
        {typeof enabled === 'boolean' && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={enabled} onChange={(e) => onToggle(e.target.checked)} />
            Visible
          </label>
        )}
      </div>
      {children}
    </section>
  );
}

export default function HomepageSettings() {
  const [draft, setDraft] = useState(null);
  const [published, setPublished] = useState(null);
  const [hasUnpublishedChanges, setDirtyRemote] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [device, setDevice] = useState('desktop');
  const [panel, setPanel] = useState('split'); // split | editor | preview (mobile)
  const [previewKey, setPreviewKey] = useState(0);
  const [previewReady, setPreviewReady] = useState(false);
  const [isLocalDirty, setIsLocalDirty] = useState(false);
  const iframeRef = useRef(null);

  const pushPreview = useCallback((nextDraft) => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !nextDraft) return;
    win.postMessage({ type: 'woodify-homepage-draft', draft: nextDraft }, '*');
  }, []);

  useEffect(() => {
    api.get('/homepage/admin')
      .then((data) => {
        const d = data.draft || {
          hero: data.hero,
          categoriesSection: data.categoriesSection,
          featuredSection: data.featuredSection,
          processSection: data.processSection,
        };
        d.processSection = d.processSection || { image: '', imageAlt: '' };
        setDraft(d);
        setPublished(data.published || d);
        setDirtyRemote(Boolean(data.hasUnpublishedChanges));
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Sync preview whenever draft changes (local state — no API)
  useEffect(() => {
    if (!draft || !previewReady) return;
    pushPreview(draft);
  }, [draft, previewReady, pushPreview]);

  useEffect(() => {
    function onMessage(e) {
      if (e.data?.type === 'woodify-preview-ready') {
        setPreviewReady(true);
        if (draft) pushPreview(draft);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [draft, pushPreview]);

  const setHero = (patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, hero: { ...d.hero, ...patch } }));
  };
  const setHeroCta = (key, patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, hero: { ...d.hero, [key]: { ...d.hero[key], ...patch } } }));
  };
  const setCatSec = (patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, categoriesSection: { ...d.categoriesSection, ...patch } }));
  };
  const setFeatSec = (patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, featuredSection: { ...d.featuredSection, ...patch } }));
  };
  const setProcess = (patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, processSection: { ...(d.processSection || {}), ...patch } }));
  };

  async function saveDraft() {
    setSaving(true);
    try {
      const saved = await api.put('/homepage/admin/draft', draft);
      setDraft(saved.draft || draft);
      setPublished(saved.published);
      setDirtyRemote(Boolean(saved.hasUnpublishedChanges));
      setIsLocalDirty(false);
      toast.success('Draft saved — public site unchanged');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    try {
      // Persist current editor state as draft first, then publish
      await api.put('/homepage/admin/draft', draft);
      const res = await api.post('/homepage/admin/publish');
      setDraft(res.draft);
      setPublished(res.published);
      setDirtyRemote(false);
      setIsLocalDirty(false);
      toast.success('Published — live homepage updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  }

  function refreshPreview() {
    setPreviewReady(false);
    setPreviewKey((k) => k + 1);
  }

  const deviceWidth = DEVICES[device].width;
  const statusLabel = useMemo(() => {
    if (isLocalDirty || hasUnpublishedChanges) return 'Unpublished draft changes';
    return 'In sync with live site';
  }, [hasUnpublishedChanges, isLocalDirty]);

  if (loading || !draft) {
    return (
      <div className="grid place-items-center py-24">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-oak/20 border-t-oak" />
      </div>
    );
  }

  const { hero, categoriesSection, featuredSection } = draft;
  const processSection = draft.processSection || { image: '', imageAlt: '' };
  const showEditor = panel === 'split' || panel === 'editor';
  const showPreview = panel === 'split' || panel === 'preview';

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-walnut/10 bg-cream px-4 py-3">
        <div>
          <p className="eyebrow text-oak">Homepage Management</p>
          <h1 className="font-serif text-2xl md:text-3xl">Visual editor</h1>
          <p className="text-xs text-bark/60">
            {statusLabel}
            {published?.hero?.eyebrow ? ` · Live: “${published.hero.eyebrow}”` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-walnut/15 p-1 lg:hidden">
            {[['editor', 'Editor'], ['preview', 'Preview'], ['split', 'Both']].map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPanel(k)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${panel === k ? 'bg-walnut text-cream' : 'text-bark/70'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="hidden rounded-full border border-walnut/15 p-1 sm:flex">
            {Object.entries(DEVICES).map(([key, d]) => (
              <button
                key={key}
                type="button"
                title={d.label}
                onClick={() => setDevice(key)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${device === key ? 'bg-walnut text-cream' : 'text-bark/70 hover:bg-sand'}`}
              >
                <d.icon size={14} /> {d.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={refreshPreview} className="btn-ghost" title="Refresh preview">
            <RefreshCw size={14} />
          </button>
          <a href={previewUrl('/preview/homepage')} target="_blank" rel="noreferrer" className="btn-ghost" title="Open preview tab">
            <ExternalLink size={14} />
          </a>
          <button type="button" disabled={saving} onClick={saveDraft} className="btn-ghost">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Draft
          </button>
          <button type="button" disabled={publishing} onClick={publish} className="btn-primary">
            {publishing ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
            Publish
          </button>
        </div>
      </div>

      {/* Split panels */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(320px,2fr)_minmax(0,3fr)]">
        {showEditor && (
          <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
            <SectionCard title="Hero section" enabled={hero.enabled !== false} onToggle={(v) => setHero({ enabled: v })}>
              <div className="grid gap-3">
                <Field label="Eyebrow"><input className="input" value={hero.eyebrow || ''} onChange={(e) => setHero({ eyebrow: e.target.value })} /></Field>
                <Field label="Main heading"><input className="input" value={hero.headingLine1 || ''} onChange={(e) => setHero({ headingLine1: e.target.value })} /></Field>
                <Field label="Highlighted heading"><input className="input" value={hero.headingHighlight || ''} onChange={(e) => setHero({ headingHighlight: e.target.value })} /></Field>
                <Field label="Description"><textarea className="input min-h-24" value={hero.description || ''} onChange={(e) => setHero({ description: e.target.value })} /></Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Image position">
                    <select className="input" value={hero.imagePosition || 'right'} onChange={(e) => setHero({ imagePosition: e.target.value })}>
                      <option value="right">Right</option>
                      <option value="left">Left</option>
                    </select>
                  </Field>
                  <Field label="Content alignment">
                    <select className="input" value={hero.contentAlign || 'left'} onChange={(e) => setHero({ contentAlign: e.target.value })}>
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                    </select>
                  </Field>
                </div>
                <ImageField label="Hero image" value={hero.image} onChange={(image) => setHero({ image })} />
                <Field label="Hero alt text"><input className="input" value={hero.imageAlt || ''} onChange={(e) => setHero({ imageAlt: e.target.value })} /></Field>
                <ImageField label="Secondary image" value={hero.secondaryImage} onChange={(secondaryImage) => setHero({ secondaryImage })} />
                <Field label="Optional badge text"><input className="input" value={hero.badgeText || ''} onChange={(e) => setHero({ badgeText: e.target.value })} placeholder="Leave blank unless verified" /></Field>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={Boolean(hero.badgeVisible)} onChange={(e) => setHero({ badgeVisible: e.target.checked })} />
                  Show badge
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl bg-sand/60 p-3">
                    <p className="text-sm font-medium">Primary CTA</p>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={hero.primaryCta?.visible !== false} onChange={(e) => setHeroCta('primaryCta', { visible: e.target.checked })} /> Visible</label>
                    <input className="input" placeholder="Label" value={hero.primaryCta?.label || ''} onChange={(e) => setHeroCta('primaryCta', { label: e.target.value })} />
                    <input className="input" placeholder="URL" value={hero.primaryCta?.href || ''} onChange={(e) => setHeroCta('primaryCta', { href: e.target.value })} />
                  </div>
                  <div className="space-y-2 rounded-xl bg-sand/60 p-3">
                    <p className="text-sm font-medium">Secondary CTA</p>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={hero.secondaryCta?.visible !== false} onChange={(e) => setHeroCta('secondaryCta', { visible: e.target.checked })} /> Visible</label>
                    <input className="input" placeholder="Label" value={hero.secondaryCta?.label || ''} onChange={(e) => setHeroCta('secondaryCta', { label: e.target.value })} />
                    <input className="input" placeholder="URL" value={hero.secondaryCta?.href || ''} onChange={(e) => setHeroCta('secondaryCta', { href: e.target.value })} />
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Categories section" enabled={categoriesSection.enabled !== false} onToggle={(v) => setCatSec({ enabled: v })}>
              <p className="text-xs text-bark/55">Cards come from Categories (Show on homepage). Edit copy & visibility here.</p>
              <div className="grid gap-3">
                <Field label="Eyebrow"><input className="input" value={categoriesSection.eyebrow || ''} onChange={(e) => setCatSec({ eyebrow: e.target.value })} /></Field>
                <Field label="Heading"><input className="input" value={categoriesSection.heading || ''} onChange={(e) => setCatSec({ heading: e.target.value })} /></Field>
                <Field label="Description"><textarea className="input min-h-20" value={categoriesSection.description || ''} onChange={(e) => setCatSec({ description: e.target.value })} /></Field>
                <Field label="Max categories"><input type="number" min={1} max={24} className="input" value={categoriesSection.limit ?? 6} onChange={(e) => setCatSec({ limit: Number(e.target.value) || 6 })} /></Field>
              </div>
            </SectionCard>

            <SectionCard title="Featured products" enabled={featuredSection.enabled !== false} onToggle={(v) => setFeatSec({ enabled: v })}>
              <p className="text-xs text-bark/55">Products marked Featured + Live appear here.</p>
              <div className="grid gap-3">
                <Field label="Eyebrow"><input className="input" value={featuredSection.eyebrow || ''} onChange={(e) => setFeatSec({ eyebrow: e.target.value })} /></Field>
                <Field label="Heading"><input className="input" value={featuredSection.heading || ''} onChange={(e) => setFeatSec({ heading: e.target.value })} /></Field>
                <Field label="Description"><textarea className="input min-h-20" value={featuredSection.description || ''} onChange={(e) => setFeatSec({ description: e.target.value })} /></Field>
                <Field label="Max products"><input type="number" min={1} max={24} className="input" value={featuredSection.limit ?? 6} onChange={(e) => setFeatSec({ limit: Number(e.target.value) || 6 })} /></Field>
                <Field label="View All label"><input className="input" value={featuredSection.viewAllLabel || ''} onChange={(e) => setFeatSec({ viewAllLabel: e.target.value })} /></Field>
                <Field label="View All URL"><input className="input" value={featuredSection.viewAllHref || ''} onChange={(e) => setFeatSec({ viewAllHref: e.target.value })} /></Field>
              </div>
            </SectionCard>

            <SectionCard title="Process photo">
              <p className="text-xs text-bark/55">The large photo beside “From enquiry to delivery”. A portrait image works best. Save draft, then Publish to update the live site.</p>
              <ImageField
                label="Photo"
                value={processSection.image}
                onChange={(image) => setProcess({ image })}
                hint="Shown on the homepage process section. Leave empty to keep the placeholder."
              />
              <Field label="Alt text">
                <input className="input" value={processSection.imageAlt || ''} onChange={(e) => setProcess({ imageAlt: e.target.value })} placeholder="Describe the photo" />
              </Field>
            </SectionCard>
          </div>
        )}

        {showPreview && (
          <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-walnut/10 bg-walnut/5">
            <div className="flex items-center justify-between border-b border-walnut/10 bg-cream/80 px-4 py-2 text-xs text-bark/60">
              <span>Live preview · same public components · {DEVICES[device].label}</span>
              <span className={`rounded-full px-2 py-0.5 ${previewReady ? 'bg-moss/15 text-moss' : 'bg-honey/40 text-bark'}`}>
                {previewReady ? 'Synced' : 'Loading…'}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3 md:p-4">
              <div
                className="h-full overflow-hidden rounded-xl bg-cream shadow-xl ring-1 ring-walnut/10 transition-all"
                style={{ width: deviceWidth, maxWidth: '100%' }}
              >
                <iframe
                  key={previewKey}
                  ref={iframeRef}
                  title="Homepage live preview"
                  src={previewUrl('/preview/homepage')}
                  className="h-full min-h-[70vh] w-full border-0 bg-cream"
                  onLoad={() => {
                    // Fallback if ready message already fired
                    setTimeout(() => draft && pushPreview(draft), 200);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
