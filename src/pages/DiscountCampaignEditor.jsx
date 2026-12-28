import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Loader2, Save, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';
import Img from '../components/Img';
import CmsLivePreview, { DeviceToggle, PanelToggle } from '../components/CmsLivePreview';
import { previewUrl } from '../lib/site';

const TABS = [
  ['campaign', 'Campaign'],
  ['design', 'Tag design'],
  ['rope', 'Rope'],
  ['content', 'Tag content'],
  ['popup', 'Popup'],
  ['eligibility', 'Products'],
  ['display', 'Display rules'],
];

const PAGE_OPTIONS = [
  ['/', 'Home'],
  ['/products', 'Products'],
  ['/custom-orders', 'Custom orders'],
  ['/bulk-orders', 'Bulk orders'],
  ['/about', 'About'],
  ['/faq', 'FAQ'],
  ['/contact', 'Contact'],
];

function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-bark/80">{label}</span>
      {children}
    </label>
  );
}

function toLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function ImageField({ label, value, onChange }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await api.upload(file);
      onChange(url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }
  return (
    <Field label={label}>
      <div className="flex flex-wrap items-start gap-3">
        {value ? <Img src={value} className="h-16 w-16 rounded-xl object-cover ring-1 ring-walnut/10" /> : null}
        <div className="min-w-[180px] flex-1 space-y-2">
          <input value={value || ''} onChange={(e) => onChange(e.target.value)} className="input" placeholder="Image URL" />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost text-xs">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload
          </button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
    </Field>
  );
}

export default function DiscountCampaignEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [catalog, setCatalog] = useState({ products: [], categories: [] });
  const [previewRows, setPreviewRows] = useState([]);
  const [tab, setTab] = useState('campaign');
  const [device, setDevice] = useState('desktop');
  const [panel, setPanel] = useState('split');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [query, setQuery] = useState('');
  const iframeRef = useRef(null);

  const draft = campaign?.draft;
  const rope = draft?.rope || {};

  const load = useCallback(async () => {
    const [doc, designData, catalogData] = await Promise.all([
      api.get(`/discount-campaigns/${id}`),
      api.get('/discount-campaigns/designs'),
      api.get('/discount-campaigns/catalog'),
    ]);
    const next = {
      ...doc,
      draft: {
        ...doc.draft,
        rope: {
          interactionEnabled: true,
          pullThreshold: 72,
          pullSensitivity: 1,
          swingIntensity: 1,
          springBack: true,
          pullSound: false,
          desktop: true,
          mobile: true,
          ...(doc.draft?.rope || {}),
        },
        popup: {
          fullscreen: true,
          subtitle: '',
          subtitleTa: '',
          gallery: [],
          backgroundImage: '',
          textColor: '#2b1f17',
          headingColor: '#2b1f17',
          accentColor: '#b9783f',
          fontFamily: 'serif',
          layout: 'split',
          entrance: 'rise',
          ...(doc.draft?.popup || {}),
        },
      },
    };
    setCampaign(next);
    setDesigns(designData.items || []);
    setCatalog(catalogData);
    setPreviewRows(doc.eligibilityPreview?.items || []);
  }, [id]);

  useEffect(() => {
    load().catch((err) => toast.error(err.message));
  }, [load]);

  useEffect(() => {
    if (!draft) return undefined;
    const t = setTimeout(() => {
      api.post(`/discount-campaigns/${id}/preview`, { draft })
        .then((data) => setPreviewRows(data.items || []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [draft, id]);

  const previewCampaign = useMemo(() => {
    if (!campaign) return null;
    return { id: campaign.id, ...campaign.draft };
  }, [campaign]);

  function patch(path, value) {
    setCampaign((prev) => {
      const next = structuredClone(prev);
      const keys = path.split('.');
      let cur = next;
      for (let i = 0; i < keys.length - 1; i += 1) cur = cur[keys[i]];
      cur[keys[keys.length - 1]] = value;
      return next;
    });
  }

  function patchDraft(section, key, value) {
    patch(`draft.${section}.${key}`, value);
  }

  async function saveDraft() {
    setSaving(true);
    try {
      const saved = await api.put(`/discount-campaigns/${id}`, {
        name: campaign.name,
        description: campaign.description,
        priority: campaign.priority,
        startAt: campaign.startAt,
        endAt: campaign.endAt,
        draft: campaign.draft,
      });
      setCampaign(saved);
      setPreviewRows(saved.eligibilityPreview?.items || []);
      toast.success('Draft saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    try {
      await saveDraft();
      const published = await api.post(`/discount-campaigns/${id}/publish`, { enabled: true });
      setCampaign(published);
      toast.success('Campaign published');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  }

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (catalog.products || []).filter((p) => !q || `${p.name} ${p.sku} ${p.slug}`.toLowerCase().includes(q));
  }, [catalog.products, query]);

  if (!campaign || !draft) {
    return <div className="grid min-h-[40vh] place-items-center text-bark/50">Loading campaign…</div>;
  }

  const selectedProducts = new Set((draft.eligibility.productIds || []).map(String));
  const selectedCategories = new Set((draft.eligibility.categoryIds || []).map(String));
  const excluded = new Set((draft.eligibility.excludedProductIds || []).map(String));

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/discount-campaigns" className="btn-ghost px-2 py-1"><ArrowLeft size={16} /></Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-oak">Marketing · Discount Campaigns</p>
            <h2 className="font-serif text-2xl">{campaign.name}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PanelToggle panel={panel} onChange={setPanel} />
          <DeviceToggle device={device} onChange={setDevice} />
          <button type="button" onClick={saveDraft} disabled={saving} className="btn-ghost">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save draft
          </button>
          <button type="button" onClick={publish} disabled={publishing} className="btn-primary">
            {publishing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Publish
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${tab === key ? 'bg-walnut text-cream' : 'bg-white text-bark/70 ring-1 ring-walnut/10'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`grid min-h-0 flex-1 gap-3 ${panel === 'split' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(320px,42%)]' : ''}`}>
        {(panel === 'editor' || panel === 'split') && (
          <div className="min-h-0 space-y-4 overflow-y-auto rounded-2xl border border-walnut/10 bg-white p-4">
            {tab === 'campaign' && (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Campaign name"><input className="input" value={campaign.name} onChange={(e) => setCampaign({ ...campaign, name: e.target.value })} /></Field>
                <Field label="Priority (higher wins)"><input className="input" type="number" value={campaign.priority} onChange={(e) => setCampaign({ ...campaign, priority: Number(e.target.value) })} /></Field>
                <Field label="Description"><textarea className="input min-h-24 md:col-span-2" value={campaign.description} onChange={(e) => setCampaign({ ...campaign, description: e.target.value })} /></Field>
                <Field label="Start date"><input className="input" type="datetime-local" value={toLocalInput(campaign.startAt)} onChange={(e) => setCampaign({ ...campaign, startAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
                <Field label="End date"><input className="input" type="datetime-local" value={toLocalInput(campaign.endAt)} onChange={(e) => setCampaign({ ...campaign, endAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
                <p className="text-xs text-bark/50 md:col-span-2">Status: <strong className="capitalize">{campaign.status}</strong>. Drafts never appear on the website. Only published campaigns inside their dates can go live.</p>
              </div>
            )}

            {tab === 'design' && (
              <div className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  {designs.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => {
                        patchDraft('design', 'designKey', d.key);
                        if (d.defaults) {
                          Object.entries(d.defaults).forEach(([k, v]) => patchDraft('design', k, v));
                        }
                      }}
                      className={`rounded-xl border p-3 text-left ${draft.design.designKey === d.key ? 'border-oak bg-honey/20' : 'border-walnut/10'}`}
                    >
                      <p className="font-medium">{d.name}</p>
                      <p className="text-xs text-bark/55">{d.description}</p>
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Wood color"><input className="input" type="color" value={draft.design.woodColor} onChange={(e) => patchDraft('design', 'woodColor', e.target.value)} /></Field>
                  <Field label="Border color"><input className="input" type="color" value={draft.design.borderColor} onChange={(e) => patchDraft('design', 'borderColor', e.target.value)} /></Field>
                  <Field label="Background texture">
                    <select className="input" value={draft.design.backgroundTexture} onChange={(e) => patchDraft('design', 'backgroundTexture', e.target.value)}>
                      <option value="planks">Planks</option>
                      <option value="grain">Grain</option>
                      <option value="smooth">Smooth</option>
                      <option value="vintage">Vintage</option>
                    </select>
                  </Field>
                  <Field label="Border style">
                    <select className="input" value={draft.design.borderStyle} onChange={(e) => patchDraft('design', 'borderStyle', e.target.value)}>
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                      <option value="double">Double</option>
                      <option value="none">None</option>
                    </select>
                  </Field>
                  <Field label="Width (px)"><input className="input" type="number" value={draft.design.width} onChange={(e) => patchDraft('design', 'width', Number(e.target.value))} /></Field>
                  <Field label="Height (px)"><input className="input" type="number" value={draft.design.height} onChange={(e) => patchDraft('design', 'height', Number(e.target.value))} /></Field>
                  <Field label="Border radius"><input className="input" type="number" value={draft.design.borderRadius} onChange={(e) => patchDraft('design', 'borderRadius', Number(e.target.value))} /></Field>
                  <Field label="Rope color"><input className="input" type="color" value={draft.design.ropeColor} onChange={(e) => patchDraft('design', 'ropeColor', e.target.value)} /></Field>
                  <Field label="Rope length"><input className="input" type="number" value={draft.design.ropeLength} onChange={(e) => patchDraft('design', 'ropeLength', Number(e.target.value))} /></Field>
                  <Field label="Rope thickness"><input className="input" type="number" value={draft.design.ropeThickness} onChange={(e) => patchDraft('design', 'ropeThickness', Number(e.target.value))} /></Field>
                  <Field label="Typography">
                    <select className="input" value={draft.design.fontFamily} onChange={(e) => patchDraft('design', 'fontFamily', e.target.value)}>
                      <option value="sans">Sans</option>
                      <option value="serif">Serif</option>
                    </select>
                  </Field>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.design.shadow} onChange={(e) => patchDraft('design', 'shadow', e.target.checked)} /> Shadow</label>
                </div>
                {draft.design.designKey === 'custom' && (
                  <ImageField label="Custom tag image" value={draft.design.customImage} onChange={(v) => patchDraft('design', 'customImage', v)} />
                )}
              </div>
            )}

            {tab === 'rope' && (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.interactionEnabled !== false} onChange={(e) => patchDraft('rope', 'interactionEnabled', e.target.checked)} /> Enable rope interaction</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.desktop !== false} onChange={(e) => patchDraft('rope', 'desktop', e.target.checked)} /> Desktop drag</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.mobile !== false} onChange={(e) => patchDraft('rope', 'mobile', e.target.checked)} /> Mobile drag</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.springBack !== false} onChange={(e) => patchDraft('rope', 'springBack', e.target.checked)} /> Spring-back animation</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.pullSound === true} onChange={(e) => patchDraft('rope', 'pullSound', e.target.checked)} /> Pull sound</label>
                <Field label="Rope color"><input className="input" type="color" value={draft.design.ropeColor} onChange={(e) => patchDraft('design', 'ropeColor', e.target.value)} /></Field>
                <Field label="Rope length"><input className="input" type="number" value={draft.design.ropeLength} onChange={(e) => patchDraft('design', 'ropeLength', Number(e.target.value))} /></Field>
                <Field label="Rope thickness"><input className="input" type="number" value={draft.design.ropeThickness} onChange={(e) => patchDraft('design', 'ropeThickness', Number(e.target.value))} /></Field>
                <Field label="Pull threshold (px)"><input className="input" type="number" value={rope.pullThreshold ?? 72} onChange={(e) => patchDraft('rope', 'pullThreshold', Number(e.target.value))} /></Field>
                <Field label="Pull sensitivity"><input className="input" type="number" step="0.1" min="0.4" max="2" value={rope.pullSensitivity ?? 1} onChange={(e) => patchDraft('rope', 'pullSensitivity', Number(e.target.value))} /></Field>
                <Field label="Swing intensity"><input className="input" type="number" step="0.1" min="0" max="2" value={rope.swingIntensity ?? 1} onChange={(e) => patchDraft('rope', 'swingIntensity', Number(e.target.value))} /></Field>
                <p className="text-xs text-bark/50 md:col-span-2">Shoppers can drag the rope or tag. Crossing the pull threshold opens the full-screen offer. Clicking the tag still works for keyboard and assistive use.</p>
              </div>
            )}

            {tab === 'content' && (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Main heading"><input className="input" value={draft.tag.heading} onChange={(e) => patchDraft('tag', 'heading', e.target.value)} /></Field>
                <Field label="Tamil heading"><input className="input" value={draft.tag.headingTa} onChange={(e) => patchDraft('tag', 'headingTa', e.target.value)} /></Field>
                <Field label="Subtitle"><input className="input" value={draft.tag.subtitle} onChange={(e) => patchDraft('tag', 'subtitle', e.target.value)} /></Field>
                <Field label="Tamil subtitle"><input className="input" value={draft.tag.subtitleTa} onChange={(e) => patchDraft('tag', 'subtitleTa', e.target.value)} /></Field>
                <Field label="Button text"><input className="input" value={draft.tag.buttonText} onChange={(e) => patchDraft('tag', 'buttonText', e.target.value)} /></Field>
                <Field label="Icon">
                  <select className="input" value={draft.tag.icon} onChange={(e) => { patchDraft('tag', 'icon', e.target.value); patchDraft('design', 'icon', e.target.value); }}>
                    <option value="hand">Hand</option>
                    <option value="tag">Tag</option>
                    <option value="percent">Percent</option>
                    <option value="gift">Gift</option>
                    <option value="none">None</option>
                  </select>
                </Field>
                <Field label="Font size"><input className="input" type="number" value={draft.tag.fontSize} onChange={(e) => patchDraft('tag', 'fontSize', Number(e.target.value))} /></Field>
                <Field label="Text color"><input className="input" type="color" value={draft.tag.textColor} onChange={(e) => patchDraft('tag', 'textColor', e.target.value)} /></Field>
                <Field label="Text alignment">
                  <select className="input" value={draft.tag.textAlign} onChange={(e) => patchDraft('tag', 'textAlign', e.target.value)}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </Field>
              </div>
            )}

            {tab === 'popup' && (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={draft.popup.fullscreen !== false} onChange={(e) => patchDraft('popup', 'fullscreen', e.target.checked)} /> Enable full-screen mode</label>
                <Field label="Popup design">
                  <select className="input" value={draft.popup.template} onChange={(e) => patchDraft('popup', 'template', e.target.value)}>
                    <option value="wood-classic">Classic wood</option>
                    <option value="wood-dark">Dark walnut</option>
                    <option value="cream-card">Cream card</option>
                    <option value="honey-banner">Honey banner</option>
                  </select>
                </Field>
                <Field label="Layout template">
                  <select className="input" value={draft.popup.layout || 'split'} onChange={(e) => patchDraft('popup', 'layout', e.target.value)}>
                    <option value="split">Split</option>
                    <option value="centered">Centered</option>
                    <option value="gallery">Gallery</option>
                  </select>
                </Field>
                <Field label="Entrance animation">
                  <select className="input" value={draft.popup.entrance || 'rise'} onChange={(e) => patchDraft('popup', 'entrance', e.target.value)}>
                    <option value="fade">Fade</option>
                    <option value="rise">Rise</option>
                    <option value="reveal">Reveal</option>
                  </select>
                </Field>
                <Field label="Typography">
                  <select className="input" value={draft.popup.fontFamily || 'serif'} onChange={(e) => patchDraft('popup', 'fontFamily', e.target.value)}>
                    <option value="serif">Serif</option>
                    <option value="sans">Sans</option>
                  </select>
                </Field>
                <Field label="Popup background"><input className="input" type="color" value={draft.popup.background} onChange={(e) => patchDraft('popup', 'background', e.target.value)} /></Field>
                <Field label="Heading color"><input className="input" type="color" value={draft.popup.headingColor || '#2b1f17'} onChange={(e) => patchDraft('popup', 'headingColor', e.target.value)} /></Field>
                <Field label="Text color"><input className="input" type="color" value={draft.popup.textColor || '#2b1f17'} onChange={(e) => patchDraft('popup', 'textColor', e.target.value)} /></Field>
                <Field label="Accent color"><input className="input" type="color" value={draft.popup.accentColor || '#b9783f'} onChange={(e) => patchDraft('popup', 'accentColor', e.target.value)} /></Field>
                <Field label="Heading"><input className="input" value={draft.popup.heading} onChange={(e) => patchDraft('popup', 'heading', e.target.value)} /></Field>
                <Field label="Tamil heading"><input className="input" value={draft.popup.headingTa} onChange={(e) => patchDraft('popup', 'headingTa', e.target.value)} /></Field>
                <Field label="Subtitle"><input className="input" value={draft.popup.subtitle || ''} onChange={(e) => patchDraft('popup', 'subtitle', e.target.value)} /></Field>
                <Field label="Tamil subtitle"><input className="input" value={draft.popup.subtitleTa || ''} onChange={(e) => patchDraft('popup', 'subtitleTa', e.target.value)} /></Field>
                <Field label="Discount type">
                  <select className="input" value={draft.popup.discountType} onChange={(e) => patchDraft('popup', 'discountType', e.target.value)}>
                    <option value="percent">Percentage</option>
                    <option value="fixed">Fixed amount</option>
                  </select>
                </Field>
                <Field label="Discount value"><input className="input" type="number" value={draft.popup.discountValue} onChange={(e) => patchDraft('popup', 'discountValue', Number(e.target.value))} /></Field>
                <Field label="Description"><textarea className="input min-h-20" value={draft.popup.description} onChange={(e) => patchDraft('popup', 'description', e.target.value)} /></Field>
                <Field label="Tamil description"><textarea className="input min-h-20" value={draft.popup.descriptionTa} onChange={(e) => patchDraft('popup', 'descriptionTa', e.target.value)} /></Field>
                <Field label="CTA button text"><input className="input" value={draft.popup.ctaText} onChange={(e) => patchDraft('popup', 'ctaText', e.target.value)} /></Field>
                <Field label="Tamil CTA text"><input className="input" value={draft.popup.ctaTextTa} onChange={(e) => patchDraft('popup', 'ctaTextTa', e.target.value)} /></Field>
                <Field label="CTA destination"><input className="input" value={draft.popup.ctaHref} onChange={(e) => patchDraft('popup', 'ctaHref', e.target.value)} /></Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.popup.showClose} onChange={(e) => patchDraft('popup', 'showClose', e.target.checked)} /> Show close button</label>
                <div className="md:col-span-2">
                  <ImageField label="Background image" value={draft.popup.backgroundImage || ''} onChange={(v) => patchDraft('popup', 'backgroundImage', v)} />
                </div>
                <div className="md:col-span-2">
                  <ImageField label="Promotional image" value={draft.popup.image} onChange={(v) => patchDraft('popup', 'image', v)} />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <p className="text-sm font-medium text-bark/80">Promotional image gallery</p>
                  {(draft.popup.gallery || []).map((url, index) => (
                    <div key={`${url}-${index}`} className="flex items-start gap-2">
                      <div className="flex-1">
                        <ImageField
                          label={`Gallery image ${index + 1}`}
                          value={url}
                          onChange={(v) => {
                            const next = [...(draft.popup.gallery || [])];
                            next[index] = v;
                            patchDraft('popup', 'gallery', next);
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn-ghost mt-6 text-xs"
                        onClick={() => patchDraft('popup', 'gallery', (draft.popup.gallery || []).filter((_, i) => i !== index))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => patchDraft('popup', 'gallery', [...(draft.popup.gallery || []), ''])}
                  >
                    Add gallery image
                  </button>
                </div>
              </div>
            )}

            {tab === 'eligibility' && (
              <div className="space-y-4">
                <Field label="Eligibility mode">
                  <select className="input" value={draft.eligibility.mode} onChange={(e) => patchDraft('eligibility', 'mode', e.target.value)}>
                    <option value="all">All products</option>
                    <option value="products">Selected products</option>
                    <option value="categories">Selected categories</option>
                  </select>
                </Field>
                {draft.eligibility.mode === 'categories' && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {catalog.categories.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 rounded-xl border border-walnut/10 px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selectedCategories.has(String(c.id))}
                          onChange={(e) => {
                            const next = new Set(selectedCategories);
                            if (e.target.checked) next.add(String(c.id));
                            else next.delete(String(c.id));
                            patchDraft('eligibility', 'categoryIds', [...next]);
                          }}
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                )}
                <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products by name or SKU" />
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-bark/50">
                      <tr>
                        <th className="py-2">Use</th>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Regular</th>
                        <th>Discount</th>
                        <th>Final</th>
                        <th>Exclude</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => {
                        const row = previewRows.find((r) => String(r.id) === String(p.id));
                        const override = (draft.eligibility.productOverrides || []).find((o) => String(o.productId) === String(p.id));
                        return (
                          <tr key={p.id} className="border-t border-walnut/10">
                            <td className="py-2">
                              <input
                                type="checkbox"
                                disabled={draft.eligibility.mode !== 'products'}
                                checked={draft.eligibility.mode !== 'products' || selectedProducts.has(String(p.id))}
                                onChange={(e) => {
                                  const next = new Set(selectedProducts);
                                  if (e.target.checked) next.add(String(p.id));
                                  else next.delete(String(p.id));
                                  patchDraft('eligibility', 'productIds', [...next]);
                                }}
                              />
                            </td>
                            <td>
                              <div className="flex items-center gap-2">
                                <Img src={p.image} className="h-8 w-8 rounded object-cover" />
                                <span>{p.name}</span>
                              </div>
                            </td>
                            <td>{p.sku}</td>
                            <td>{money(row?.regularPrice ?? p.price)}</td>
                            <td>
                              <input
                                className="input w-20 px-2 py-1"
                                type="number"
                                placeholder={String(draft.popup.discountValue)}
                                value={override?.discountValue ?? ''}
                                onChange={(e) => {
                                  const rest = (draft.eligibility.productOverrides || []).filter((o) => String(o.productId) !== String(p.id));
                                  if (e.target.value === '') patchDraft('eligibility', 'productOverrides', rest);
                                  else patchDraft('eligibility', 'productOverrides', [...rest, { productId: p.id, discountType: draft.popup.discountType, discountValue: Number(e.target.value) }]);
                                }}
                              />
                            </td>
                            <td>{row ? money(row.discountedPrice) : '—'}</td>
                            <td>
                              <input
                                type="checkbox"
                                checked={excluded.has(String(p.id))}
                                onChange={(e) => {
                                  const next = new Set(excluded);
                                  if (e.target.checked) next.add(String(p.id));
                                  else next.delete(String(p.id));
                                  patchDraft('eligibility', 'excludedProductIds', [...next]);
                                }}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-bark/50">Original product prices stay unchanged. Final prices are calculated by the API.</p>
              </div>
            )}

            {tab === 'display' && (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.display.siteWide} onChange={(e) => patchDraft('display', 'siteWide', e.target.checked)} /> Website-wide visibility</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.display.desktop} onChange={(e) => patchDraft('display', 'desktop', e.target.checked)} /> Desktop</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.display.tablet} onChange={(e) => patchDraft('display', 'tablet', e.target.checked)} /> Tablet</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.display.mobile} onChange={(e) => patchDraft('display', 'mobile', e.target.checked)} /> Mobile</label>
                {!draft.display.siteWide && (
                  <div className="md:col-span-2 grid gap-2 sm:grid-cols-2">
                    {PAGE_OPTIONS.map(([path, label]) => (
                      <label key={path} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={(draft.display.pages || []).includes(path)}
                          onChange={(e) => {
                            const next = new Set(draft.display.pages || []);
                            if (e.target.checked) next.add(path);
                            else next.delete(path);
                            patchDraft('display', 'pages', [...next]);
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                )}
                <Field label="Widget position">
                  <select className="input" value={draft.display.position} onChange={(e) => patchDraft('display', 'position', e.target.value)}>
                    <option value="top-right">Top right</option>
                    <option value="top-left">Top left</option>
                  </select>
                </Field>
                <Field label="Display frequency">
                  <select className="input" value={draft.display.frequency} onChange={(e) => patchDraft('display', 'frequency', e.target.value)}>
                    <option value="always">Always</option>
                    <option value="once-session">Once per session</option>
                    <option value="once-day">Once per day</option>
                  </select>
                </Field>
                <Field label="Dismissal behavior">
                  <select className="input" value={draft.display.dismissBehavior} onChange={(e) => patchDraft('display', 'dismissBehavior', e.target.value)}>
                    <option value="session">Hide for this session</option>
                    <option value="day">Hide for one day</option>
                    <option value="forever">Hide until cleared</option>
                  </select>
                </Field>
              </div>
            )}
          </div>
        )}

        {(panel === 'preview' || panel === 'split') && (
          <CmsLivePreview
            previewUrl={previewUrl('/preview/discount-campaign')}
            draft={previewCampaign}
            messageType="woodify-discount-draft"
            title="Campaign preview"
            device={device}
            onDeviceChange={setDevice}
            ready={ready}
            onReadyChange={setReady}
            iframeRef={iframeRef}
          />
        )}
      </div>
    </div>
  );
}
