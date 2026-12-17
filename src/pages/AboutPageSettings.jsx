import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import Img from '../components/Img';
import CmsLivePreview, { DeviceToggle, PanelToggle } from '../components/CmsLivePreview';
import { previewUrl } from '../lib/site';

function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-bark/80">{label}</span>
      {children}
    </label>
  );
}

function SectionCard({ title, enabled, onToggle, children }) {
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
          <span className="grid h-20 w-20 place-items-center rounded-xl border border-dashed border-walnut/20 text-xs text-bark/40">No image</span>
        )}
        <div className="min-w-[160px] flex-1 space-y-2">
          <input className="input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Image URL" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost text-xs">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className="btn-ghost text-xs text-red-700">
                Remove
              </button>
            )}
          </div>
          {hint && <p className="text-xs text-bark/50">{hint}</p>}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
    </label>
  );
}

function ListEditor({ items = [], onChange, blank, fields }) {
  const update = (index, patch) => onChange(items.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const move = (index, dir) => {
    const next = [...items];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next.map((it, i) => ({ ...it, order: i })));
  };
  const remove = (index) => onChange(items.filter((_, i) => i !== index).map((it, i) => ({ ...it, order: i })));
  const add = () => onChange([...items, { ...blank(), order: items.length }]);

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={item.id || i} className="space-y-2 rounded-2xl border border-walnut/10 bg-sand/30 p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {fields.map((f) =>
              f.type === 'image' ? (
                <div key={f.key} className="sm:col-span-2">
                  <ImageField label={f.label} value={item[f.key] || ''} onChange={(v) => update(i, { [f.key]: v })} />
                </div>
              ) : f.type === 'textarea' ? (
                <div key={f.key} className="sm:col-span-2">
                  <Field label={f.label}>
                    <textarea className="input min-h-[70px]" value={item[f.key] || ''} onChange={(e) => update(i, { [f.key]: e.target.value })} />
                  </Field>
                </div>
              ) : (
                <Field key={f.key} label={f.label}>
                  <input className="input" value={item[f.key] || ''} onChange={(e) => update(i, { [f.key]: e.target.value })} />
                </Field>
              )
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={item.visible !== false} onChange={(e) => update(i, { visible: e.target.checked })} />
              Visible
            </label>
            <button type="button" className="btn-ghost px-2 py-1" onClick={() => move(i, -1)}>
              <ArrowUp size={14} />
            </button>
            <button type="button" className="btn-ghost px-2 py-1" onClick={() => move(i, 1)}>
              <ArrowDown size={14} />
            </button>
            <button type="button" className="btn-ghost px-2 py-1 text-red-700" onClick={() => remove(i)}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-ghost text-xs">
        <Plus size={14} /> Add item
      </button>
    </div>
  );
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function AboutPageSettings() {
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
      .get('/about-page/admin')
      .then((data) => {
        setDraft(data.draft || data);
        setPublished(data.published || data.draft);
        setDirtyRemote(Boolean(data.hasUnpublishedChanges));
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const setSection = (key, patch) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));
  };

  async function saveDraft() {
    setSaving(true);
    try {
      const saved = await api.put('/about-page/admin/draft', draft);
      setDraft(saved.draft || draft);
      setPublished(saved.published);
      setDirtyRemote(Boolean(saved.hasUnpublishedChanges));
      setIsLocalDirty(false);
      toast.success('Draft saved — public About page unchanged');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    try {
      await api.put('/about-page/admin/draft', draft);
      const res = await api.post('/about-page/admin/publish');
      setDraft(res.draft);
      setPublished(res.published);
      setDirtyRemote(false);
      setIsLocalDirty(false);
      toast.success('Published — live About page updated');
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

  const statusLabel = isLocalDirty || hasUnpublishedChanges ? 'Unpublished draft changes' : 'In sync with live site';
  const showEditor = panel === 'split' || panel === 'editor';
  const showPreview = panel === 'split' || panel === 'preview';
  const { hero, glance, whoWeAre, craftsmanship, experience, team, location, cta } = draft;

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-walnut/10 bg-cream px-4 py-3">
        <div>
          <p className="eyebrow text-oak">About Page</p>
          <h1 className="font-serif text-2xl md:text-3xl">Visual editor</h1>
          <p className="text-xs text-bark/60">
            {statusLabel}
            {published?.hero?.heading ? ` · Live: “${published.hero.heading}”` : ''}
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
            <SectionCard title="Hero" enabled={hero?.enabled !== false} onToggle={(v) => setSection('hero', { enabled: v })}>
              <Field label="Eyebrow">
                <input className="input" value={hero?.eyebrow || ''} onChange={(e) => setSection('hero', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={hero?.heading || ''} onChange={(e) => setSection('hero', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[100px]" value={hero?.description || ''} onChange={(e) => setSection('hero', { description: e.target.value })} />
              </Field>
              <ImageField
                label="Hero image"
                value={hero?.image || ''}
                onChange={(image) => setSection('hero', { image })}
                hint="Use authentic Woodify photography only."
              />
              <Field label="Image alt text">
                <input className="input" value={hero?.imageAlt || ''} onChange={(e) => setSection('hero', { imageAlt: e.target.value })} />
              </Field>
            </SectionCard>

            <SectionCard title="At a glance" enabled={glance?.enabled !== false} onToggle={(v) => setSection('glance', { enabled: v })}>
              <Field label="Heading">
                <input className="input" value={glance?.heading || ''} onChange={(e) => setSection('glance', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[90px]" value={glance?.description || ''} onChange={(e) => setSection('glance', { description: e.target.value })} />
              </Field>
              <ListEditor
                items={glance?.items || []}
                onChange={(items) => setSection('glance', { items })}
                blank={() => ({ id: uid('g'), label: '', value: '', visible: true })}
                fields={[
                  { key: 'label', label: 'Label' },
                  { key: 'value', label: 'Value' },
                ]}
              />
            </SectionCard>

            <SectionCard title="Who we are" enabled={whoWeAre?.enabled !== false} onToggle={(v) => setSection('whoWeAre', { enabled: v })}>
              <Field label="Eyebrow">
                <input className="input" value={whoWeAre?.eyebrow || ''} onChange={(e) => setSection('whoWeAre', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={whoWeAre?.heading || ''} onChange={(e) => setSection('whoWeAre', { heading: e.target.value })} />
              </Field>
              <Field label="Body (blank line = new paragraph)">
                <textarea className="input min-h-[160px]" value={whoWeAre?.body || ''} onChange={(e) => setSection('whoWeAre', { body: e.target.value })} />
              </Field>
              <ImageField label="Image 1" value={whoWeAre?.image1 || ''} onChange={(image1) => setSection('whoWeAre', { image1 })} />
              <Field label="Image 1 alt">
                <input className="input" value={whoWeAre?.image1Alt || ''} onChange={(e) => setSection('whoWeAre', { image1Alt: e.target.value })} />
              </Field>
              <ImageField label="Image 2" value={whoWeAre?.image2 || ''} onChange={(image2) => setSection('whoWeAre', { image2 })} />
              <Field label="Image 2 alt">
                <input className="input" value={whoWeAre?.image2Alt || ''} onChange={(e) => setSection('whoWeAre', { image2Alt: e.target.value })} />
              </Field>
            </SectionCard>

            <SectionCard
              title="Craftsmanship"
              enabled={craftsmanship?.enabled !== false}
              onToggle={(v) => setSection('craftsmanship', { enabled: v })}
            >
              <p className="text-xs text-bark/55">
                Titles, links and photos are edited here. Cards without an uploaded image stay hidden on the public About page.
              </p>
              <Field label="Eyebrow">
                <input className="input" value={craftsmanship?.eyebrow || ''} onChange={(e) => setSection('craftsmanship', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={craftsmanship?.heading || ''} onChange={(e) => setSection('craftsmanship', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[80px]" value={craftsmanship?.description || ''} onChange={(e) => setSection('craftsmanship', { description: e.target.value })} />
              </Field>
              <ListEditor
                items={craftsmanship?.items || []}
                onChange={(items) => setSection('craftsmanship', { items })}
                blank={() => ({ id: uid('c'), title: '', image: '', imageAlt: '', href: '/products', visible: true })}
                fields={[
                  { key: 'title', label: 'Title' },
                  { key: 'href', label: 'Link' },
                  { key: 'image', label: 'Image', type: 'image' },
                  { key: 'imageAlt', label: 'Alt text' },
                ]}
              />
            </SectionCard>

            <SectionCard title="Experience" enabled={experience?.enabled !== false} onToggle={(v) => setSection('experience', { enabled: v })}>
              <Field label="Eyebrow">
                <input className="input" value={experience?.eyebrow || ''} onChange={(e) => setSection('experience', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={experience?.heading || ''} onChange={(e) => setSection('experience', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[90px]" value={experience?.description || ''} onChange={(e) => setSection('experience', { description: e.target.value })} />
              </Field>
              <ListEditor
                items={experience?.highlights || []}
                onChange={(highlights) => setSection('experience', { highlights })}
                blank={() => ({ id: uid('h'), title: '', description: '', visible: true })}
                fields={[
                  { key: 'title', label: 'Title' },
                  { key: 'description', label: 'Description', type: 'textarea' },
                ]}
              />
            </SectionCard>

            <SectionCard title="Team" enabled={team?.enabled !== false} onToggle={(v) => setSection('team', { enabled: v })}>
              <p className="text-xs text-bark/55">Section hides on the public site when no visible members are added.</p>
              <Field label="Eyebrow">
                <input className="input" value={team?.eyebrow || ''} onChange={(e) => setSection('team', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={team?.heading || ''} onChange={(e) => setSection('team', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[80px]" value={team?.description || ''} onChange={(e) => setSection('team', { description: e.target.value })} />
              </Field>
              <ListEditor
                items={team?.members || []}
                onChange={(members) => setSection('team', { members })}
                blank={() => ({ id: uid('t'), name: '', role: '', photo: '', bio: '', visible: true })}
                fields={[
                  { key: 'name', label: 'Name' },
                  { key: 'role', label: 'Role / designation' },
                  { key: 'photo', label: 'Photograph', type: 'image' },
                  { key: 'bio', label: 'Short bio', type: 'textarea' },
                ]}
              />
            </SectionCard>

            <SectionCard title="Location" enabled={location?.enabled !== false} onToggle={(v) => setSection('location', { enabled: v })}>
              <Field label="Eyebrow">
                <input className="input" value={location?.eyebrow || ''} onChange={(e) => setSection('location', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={location?.heading || ''} onChange={(e) => setSection('location', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[80px]" value={location?.description || ''} onChange={(e) => setSection('location', { description: e.target.value })} />
              </Field>
              <Field label="Google Maps URL">
                <input className="input" value={location?.mapsUrl || ''} onChange={(e) => setSection('location', { mapsUrl: e.target.value })} />
              </Field>
              <Field label="Embed map URL (optional iframe src)">
                <input className="input" value={location?.embedUrl || ''} onChange={(e) => setSection('location', { embedUrl: e.target.value })} />
              </Field>
              <Field label="Business address (only if verified)">
                <input className="input" value={location?.address || ''} onChange={(e) => setSection('location', { address: e.target.value })} />
              </Field>
              <Field label="Maps button label">
                <input className="input" value={location?.buttonLabel || ''} onChange={(e) => setSection('location', { buttonLabel: e.target.value })} />
              </Field>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={location?.mapVisible !== false}
                  onChange={(e) => setSection('location', { mapVisible: e.target.checked })}
                />
                Show map panel
              </label>
            </SectionCard>

            <SectionCard title="Final CTA" enabled={cta?.enabled !== false} onToggle={(v) => setSection('cta', { enabled: v })}>
              <Field label="Eyebrow">
                <input className="input" value={cta?.eyebrow || ''} onChange={(e) => setSection('cta', { eyebrow: e.target.value })} />
              </Field>
              <Field label="Heading">
                <input className="input" value={cta?.heading || ''} onChange={(e) => setSection('cta', { heading: e.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="input min-h-[80px]" value={cta?.description || ''} onChange={(e) => setSection('cta', { description: e.target.value })} />
              </Field>
              <ListEditor
                items={cta?.buttons || []}
                onChange={(buttons) => setSection('cta', { buttons })}
                blank={() => ({ label: '', href: '/contact', visible: true })}
                fields={[
                  { key: 'label', label: 'Button label' },
                  { key: 'href', label: 'Destination' },
                ]}
              />
            </SectionCard>

            <p className="pb-4 text-xs text-bark/50">
              Do not invent team members, milestones, certifications or facility claims. 50+ years means combined team experience.
            </p>
          </div>
        )}

        {showPreview && (
          <CmsLivePreview
            previewUrl={previewUrl('/preview/about')}
            draft={draft}
            messageType="woodify-about-page-draft"
            title="About page preview"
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
