import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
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

function newLink(prefix = 'n') {
  return {
    id: `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    href: '/',
    visible: true,
    order: 999,
  };
}

function LinksEditor({ title, links, onChange }) {
  const update = (index, patch) => {
    onChange(links.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  };
  const move = (index, dir) => {
    const next = [...links];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next.map((l, i) => ({ ...l, order: i })));
  };
  const remove = (index) => onChange(links.filter((_, i) => i !== index).map((l, i) => ({ ...l, order: i })));
  const add = () => onChange([...links, { ...newLink(), order: links.length }]);

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{title}</h2>
        <button type="button" onClick={add} className="btn-ghost text-xs">
          <Plus size={14} /> Add link
        </button>
      </div>
      <div className="space-y-3">
        {links.map((l, i) => (
          <div key={l.id || i} className="grid gap-2 rounded-2xl border border-walnut/10 bg-sand/30 p-3 md:grid-cols-[1fr_1.2fr_auto]">
            <input className="input" placeholder="Label" value={l.label} onChange={(e) => update(i, { label: e.target.value })} />
            <input className="input" placeholder="/path or URL" value={l.href} onChange={(e) => update(i, { href: e.target.value })} />
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs whitespace-nowrap">
                <input type="checkbox" checked={l.visible !== false} onChange={(e) => update(i, { visible: e.target.checked })} />
                Visible
              </label>
              <button type="button" className="btn-ghost px-2 py-1.5" onClick={() => move(i, -1)} title="Move up">
                <ArrowUp size={14} />
              </button>
              <button type="button" className="btn-ghost px-2 py-1.5" onClick={() => move(i, 1)} title="Move down">
                <ArrowDown size={14} />
              </button>
              <button type="button" className="btn-ghost px-2 py-1.5 text-red-700" onClick={() => remove(i)} title="Remove">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {!links.length && <p className="text-sm text-bark/50">No links yet — add one to get started.</p>}
      </div>
    </section>
  );
}

export default function NavigationSettings() {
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
      .get('/navigation/admin')
      .then((data) => {
        setDraft(data.draft || data);
        setPublished(data.published || data.draft);
        setDirtyRemote(Boolean(data.hasUnpublishedChanges));
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const patch = (partial) => {
    setIsLocalDirty(true);
    setDraft((d) => ({ ...d, ...partial }));
  };

  async function saveDraft() {
    setSaving(true);
    try {
      const saved = await api.put('/navigation/admin/draft', draft);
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
      await api.put('/navigation/admin/draft', draft);
      const res = await api.post('/navigation/admin/publish');
      setDraft(res.draft);
      setPublished(res.published);
      setDirtyRemote(false);
      setIsLocalDirty(false);
      toast.success('Published — live navigation updated');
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

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-walnut/10 bg-cream px-4 py-3">
        <div>
          <p className="eyebrow text-oak">Site chrome</p>
          <h1 className="font-serif text-2xl md:text-3xl">Navigation editor</h1>
          <p className="text-xs text-bark/60">
            {statusLabel}
            {published?.brandName ? ` · Live brand: “${published.brandName}”` : ''}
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
              <h2 className="font-serif text-xl">Brand</h2>
              <Field label="Brand name (header & footer)">
                <input className="input" value={draft.brandName || ''} onChange={(e) => patch({ brandName: e.target.value })} />
              </Field>
            </section>

            <LinksEditor title="Header links" links={draft.headerLinks || []} onChange={(headerLinks) => patch({ headerLinks })} />

            <section className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl">Header CTA button</h2>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={draft.headerCta?.visible !== false}
                    onChange={(e) => patch({ headerCta: { ...draft.headerCta, visible: e.target.checked } })}
                  />
                  Visible
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Label">
                  <input
                    className="input"
                    value={draft.headerCta?.label || ''}
                    onChange={(e) => patch({ headerCta: { ...draft.headerCta, label: e.target.value } })}
                  />
                </Field>
                <Field label="Link">
                  <input
                    className="input"
                    value={draft.headerCta?.href || ''}
                    onChange={(e) => patch({ headerCta: { ...draft.headerCta, href: e.target.value } })}
                  />
                </Field>
              </div>
            </section>

            <section className="card space-y-4 p-5">
              <h2 className="font-serif text-xl">Footer</h2>
              <Field label="Tagline">
                <textarea className="input min-h-[90px]" value={draft.footerTagline || ''} onChange={(e) => patch({ footerTagline: e.target.value })} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Contact link label">
                  <input className="input" value={draft.footerContactLabel || ''} onChange={(e) => patch({ footerContactLabel: e.target.value })} />
                </Field>
                <Field label="Contact link URL">
                  <input className="input" value={draft.footerContactHref || ''} onChange={(e) => patch({ footerContactHref: e.target.value })} />
                </Field>
              </div>
              <Field label="Public email (footer)">
                <input
                  className="input"
                  type="email"
                  value={draft.footerEmail || ''}
                  onChange={(e) => patch({ footerEmail: e.target.value })}
                  placeholder="arbooks2026@gmail.com"
                />
              </Field>
              <Field label="Contact note">
                <input className="input" value={draft.footerContactNote || ''} onChange={(e) => patch({ footerContactNote: e.target.value })} />
              </Field>
            </section>

            <LinksEditor title="Footer explore links" links={draft.footerLinks || []} onChange={(footerLinks) => patch({ footerLinks })} />

            <section className="card space-y-4 p-5">
              <h2 className="font-serif text-xl">Dark hero pages</h2>
              <p className="text-xs text-bark/60">Paths where the transparent header uses light text (one path per line).</p>
              <textarea
                className="input min-h-[110px] font-mono text-xs"
                value={(draft.darkHeroPaths || []).join('\n')}
                onChange={(e) =>
                  patch({
                    darkHeroPaths: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </section>
          </div>
        )}

        {showPreview && (
          <CmsLivePreview
            previewUrl={previewUrl('/preview/navigation')}
            draft={draft}
            messageType="woodify-navigation-draft"
            title="Navigation preview"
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
