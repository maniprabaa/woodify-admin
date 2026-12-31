import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { detectAssetType, nameFromAssetUrl, normalizeAssetUrl } from '../lib/assets';
import InteractiveElementLibrary from '../components/InteractiveElementLibrary';
import ElementPreviewEditor from '../components/ElementPreviewEditor';
import CmsLivePreview, { DeviceToggle, PanelToggle } from '../components/CmsLivePreview';
import ConfirmDialog from '../components/ConfirmDialog';
import { previewUrl } from '../lib/site';

const TABS = [
  ['element', 'Element'],
  ['rope', 'Rope'],
  ['interaction', 'Interaction'],
  ['display', 'Display'],
];

function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-bark/80">{label}</span>
      {children}
    </label>
  );
}

function emptyDraft() {
  return {
    selectedElementId: null,
    campaignId: null,
    ropeConfiguration: {
      type: 'svg',
      color: '#8a6238',
      textureUrl: '',
      thickness: 2,
      length: 102,
      startX: 50,
      attachmentX: 50,
      attachmentY: 8,
      maxPull: 140,
      pullSensitivity: 1,
      pullThreshold: 72,
      springBack: true,
    },
    positionConfiguration: { position: 'top-right', offsetX: 0, offsetY: 0, rotation: 0, scale: 1 },
    interactionConfiguration: { interactionType: 'both', animationStyle: 'swing', animationSpeed: 1, swingIntensity: 1, pullSound: false },
    responsiveConfiguration: { desktop: true, tablet: true, mobile: true },
  };
}

export default function InteractiveElements() {
  const [elements, setElements] = useState([]);
  const [widget, setWidget] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('element');
  const [device, setDevice] = useState('desktop');
  const [panel, setPanel] = useState('split');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const draft = widget?.draft || emptyDraft();

  const load = useCallback(async () => {
    const [elementData, widgetData, campaignData, live] = await Promise.all([
      api.get('/interactive-widgets/elements'),
      api.get('/interactive-widgets'),
      api.get('/discount-campaigns'),
      api.get('/discount-campaigns/active').catch(() => ({ campaign: null })),
    ]);
    const items = elementData.items || [];
    setElements(items);
    const current = (widgetData.items || []).find((w) => w.isActive) || widgetData.items?.[0] || null;
    setWidget(current);
    setCampaigns(campaignData.items || []);
    setActiveCampaign(live.campaign ? { id: live.campaign.id, ...live.campaign } : null);
    const selectedId = current?.draft?.selectedElementId || current?.selectedElementId;
    setSelected(items.find((el) => String(el.id) === String(selectedId)) || items[0] || null);
  }, []);

  useEffect(() => {
    load().catch((err) => toast.error(err.message));
  }, [load]);

  const previewWidget = useMemo(() => {
    if (!selected) return null;
    return {
      ...draft,
      selectedElementId: selected.id,
      element: selected,
    };
  }, [draft, selected]);

  const previewPayload = useMemo(() => ({
    widget: previewWidget,
    campaign: activeCampaign,
  }), [previewWidget, activeCampaign]);

  function patchDraft(section, key, value) {
    setWidget((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      next.draft[section][key] = value;
      return next;
    });
  }

  function patchDraftRoot(key, value) {
    setWidget((prev) => (prev ? { ...prev, draft: { ...prev.draft, [key]: value } } : prev));
  }

  async function selectElement(el) {
    setSelected(el);
    setWidget((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      next.draft.selectedElementId = el.id;
      next.draft.ropeConfiguration.attachmentX = el.attachmentPoint?.x ?? 50;
      next.draft.ropeConfiguration.attachmentY = el.attachmentPoint?.y ?? 8;
      next.draft.positionConfiguration.rotation = el.rotation ?? 0;
      next.draft.positionConfiguration.scale = el.scale ?? 1;
      next.draft.positionConfiguration.offsetX = el.offsetX ?? 0;
      next.draft.positionConfiguration.offsetY = el.offsetY ?? 0;
      next.draft.positionConfiguration.position = el.defaultPosition || 'top-right';
      next.draft.interactionConfiguration.animationStyle = el.defaultAnimation || 'swing';
      next.draft.interactionConfiguration.animationSpeed = el.animationSpeed ?? 1;
      next.draft.interactionConfiguration.swingIntensity = el.swingIntensity ?? 1;
      next.draft.interactionConfiguration.interactionType = el.interactionType || 'both';
      next.draft.responsiveConfiguration.desktop = el.desktopVisible !== false;
      next.draft.responsiveConfiguration.mobile = el.mobileVisible !== false;
      return next;
    });
  }

  async function createElementFromUrl(assetUrl, name) {
    const created = await api.post('/interactive-widgets/elements', {
      name: name || 'Custom element',
      assetUrl,
      assetType: detectAssetType(assetUrl),
      width: 86,
      height: 86,
    });
    await load();
    setSelected(created);
    return created;
  }

  async function uploadElement(file) {
    setUploading(true);
    try {
      const { url } = await api.upload(file);
      await createElementFromUrl(url, file.name.replace(/\.[^.]+$/, '') || 'Custom element');
      toast.success('Element uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function addElementFromUrl(rawUrl) {
    const assetUrl = normalizeAssetUrl(rawUrl);
    if (!assetUrl) {
      toast.error('Paste a full image URL, starting with https://');
      return false;
    }
    setUploading(true);
    try {
      await createElementFromUrl(assetUrl, nameFromAssetUrl(assetUrl));
      toast.success('Element added from URL');
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await api.del(`/interactive-widgets/elements/${pendingDelete.id}`);
      toast.success('Element deleted');
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function saveElement() {
    if (!selected) return;
    try {
      const saved = await api.put(`/interactive-widgets/elements/${selected.id}`, selected);
      setSelected(saved);
      setElements((prev) => prev.map((el) => (String(el.id) === String(saved.id) ? saved : el)));
      toast.success('Element saved');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function saveDraft() {
    if (!widget) return;
    setSaving(true);
    try {
      if (selected) await api.put(`/interactive-widgets/elements/${selected.id}`, selected);
      const saved = await api.put(`/interactive-widgets/${widget.id}`, {
        name: widget.name,
        draft: { ...draft, selectedElementId: selected?.id || draft.selectedElementId },
      });
      setWidget(saved);
      toast.success('Draft saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (!widget) return;
    setPublishing(true);
    try {
      await saveDraft();
      const published = await api.post(`/interactive-widgets/${widget.id}/publish`, { isActive: true });
      setWidget(published);
      toast.success('Widget published');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  }

  if (!widget) {
    return <div className="grid min-h-[40vh] place-items-center text-bark/50">Loading interactive elements…</div>;
  }

  const rope = draft.ropeConfiguration || {};
  const position = draft.positionConfiguration || {};
  const interaction = draft.interactionConfiguration || {};
  const responsive = draft.responsiveConfiguration || {};

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-oak">Marketing · Interactive Elements</p>
          <h2 className="font-serif text-2xl">Hanging widget builder</h2>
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

      <div className={`grid min-h-0 flex-1 gap-3 ${panel === 'split' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : ''}`}>
        {(panel === 'editor' || panel === 'split') && (
          <div className="min-h-0 space-y-4 overflow-y-auto rounded-2xl border border-walnut/10 bg-white p-4">
            <InteractiveElementLibrary
              elements={elements.filter((el) => el.status !== 'archived')}
              selectedId={selected?.id}
              onSelect={selectElement}
              onUpload={uploadElement}
              onAddUrl={addElementFromUrl}
              onDelete={setPendingDelete}
              uploading={uploading}
            />

            <div className="flex flex-wrap gap-1">
              {TABS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${tab === key ? 'bg-walnut text-cream' : 'bg-sand text-bark/70'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'element' && selected && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Element name">
                  <input className="input" value={selected.name} onChange={(e) => setSelected({ ...selected, name: e.target.value })} />
                </Field>
                <Field label="Asset URL">
                  <input className="input" value={selected.assetUrl} onChange={(e) => setSelected({ ...selected, assetUrl: e.target.value })} />
                </Field>
                <Field label="Width">
                  <input className="input" type="number" value={selected.width} onChange={(e) => setSelected({ ...selected, width: Number(e.target.value) })} />
                </Field>
                <Field label="Height">
                  <input className="input" type="number" value={selected.height} onChange={(e) => setSelected({ ...selected, height: Number(e.target.value) })} />
                </Field>
                <Field label="Default position">
                  <select className="input" value={selected.defaultPosition} onChange={(e) => setSelected({ ...selected, defaultPosition: e.target.value })}>
                    <option value="top-right">Top right</option>
                    <option value="top-left">Top left</option>
                  </select>
                </Field>
                <Field label="Rotation">
                  <input className="input" type="number" value={selected.rotation} onChange={(e) => setSelected({ ...selected, rotation: Number(e.target.value) })} />
                </Field>
                <Field label="Scale">
                  <input className="input" type="number" step="0.1" value={selected.scale} onChange={(e) => setSelected({ ...selected, scale: Number(e.target.value) })} />
                </Field>
                <Field label="Horizontal offset">
                  <input className="input" type="number" value={selected.offsetX} onChange={(e) => setSelected({ ...selected, offsetX: Number(e.target.value) })} />
                </Field>
                <Field label="Vertical offset">
                  <input className="input" type="number" value={selected.offsetY} onChange={(e) => setSelected({ ...selected, offsetY: Number(e.target.value) })} />
                </Field>
                <Field label="Animation style">
                  <select className="input" value={selected.defaultAnimation} onChange={(e) => setSelected({ ...selected, defaultAnimation: e.target.value })}>
                    <option value="swing">Swing</option>
                    <option value="float">Float</option>
                    <option value="pulse">Pulse</option>
                    <option value="none">None</option>
                  </select>
                </Field>
                <Field label="Animation speed">
                  <input className="input" type="number" step="0.1" value={selected.animationSpeed} onChange={(e) => setSelected({ ...selected, animationSpeed: Number(e.target.value) })} />
                </Field>
                <Field label="Swing intensity">
                  <input className="input" type="number" step="0.1" value={selected.swingIntensity} onChange={(e) => setSelected({ ...selected, swingIntensity: Number(e.target.value) })} />
                </Field>
                <Field label="Attachment X %">
                  <input className="input" type="number" value={selected.attachmentPoint?.x ?? 50} onChange={(e) => setSelected({ ...selected, attachmentPoint: { ...selected.attachmentPoint, x: Number(e.target.value) } })} />
                </Field>
                <Field label="Attachment Y %">
                  <input className="input" type="number" value={selected.attachmentPoint?.y ?? 8} onChange={(e) => setSelected({ ...selected, attachmentPoint: { ...selected.attachmentPoint, y: Number(e.target.value) } })} />
                </Field>
                <Field label="Interaction type">
                  <select className="input" value={selected.interactionType} onChange={(e) => setSelected({ ...selected, interactionType: e.target.value })}>
                    <option value="both">Pull and click</option>
                    <option value="pull">Pull to trigger</option>
                    <option value="click">Click activation</option>
                  </select>
                </Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.desktopVisible !== false} onChange={(e) => setSelected({ ...selected, desktopVisible: e.target.checked })} /> Desktop visibility</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.mobileVisible !== false} onChange={(e) => setSelected({ ...selected, mobileVisible: e.target.checked })} /> Mobile visibility</label>
                <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={Boolean(selected.showCampaignLabel)} onChange={(e) => setSelected({ ...selected, showCampaignLabel: e.target.checked })} /> Overlay campaign label</label>
                <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={Boolean(selected.showDiscountBadge)} onChange={(e) => setSelected({ ...selected, showDiscountBadge: e.target.checked })} /> Show discount percentage</label>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button type="button" onClick={saveElement} className="btn-ghost">Save element</button>
                  {!selected.isSystem ? (
                    <button type="button" onClick={() => setPendingDelete(selected)} className="btn-ghost text-red-700">
                      <Trash2 size={16} /> Delete element
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {tab === 'rope' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Rope type">
                  <select className="input" value={rope.type} onChange={(e) => patchDraft('ropeConfiguration', 'type', e.target.value)}>
                    <option value="svg">SVG</option>
                    <option value="css">CSS</option>
                    <option value="image">Uploaded image</option>
                  </select>
                </Field>
                <Field label="Rope color">
                  <input className="input" type="color" value={rope.color || '#8a6238'} onChange={(e) => patchDraft('ropeConfiguration', 'color', e.target.value)} />
                </Field>
                <Field label="Rope texture URL">
                  <input className="input" value={rope.textureUrl || ''} onChange={(e) => patchDraft('ropeConfiguration', 'textureUrl', e.target.value)} />
                </Field>
                <Field label="Thickness">
                  <input className="input" type="number" value={rope.thickness} onChange={(e) => patchDraft('ropeConfiguration', 'thickness', Number(e.target.value))} />
                </Field>
                <Field label="Length">
                  <input className="input" type="number" value={rope.length} onChange={(e) => patchDraft('ropeConfiguration', 'length', Number(e.target.value))} />
                </Field>
                <Field label="Starting position %">
                  <input className="input" type="number" value={rope.startX} onChange={(e) => patchDraft('ropeConfiguration', 'startX', Number(e.target.value))} />
                </Field>
                <Field label="Attachment X %">
                  <input className="input" type="number" value={rope.attachmentX} onChange={(e) => patchDraft('ropeConfiguration', 'attachmentX', Number(e.target.value))} />
                </Field>
                <Field label="Attachment Y %">
                  <input className="input" type="number" value={rope.attachmentY} onChange={(e) => patchDraft('ropeConfiguration', 'attachmentY', Number(e.target.value))} />
                </Field>
                <Field label="Maximum pull distance">
                  <input className="input" type="number" value={rope.maxPull} onChange={(e) => patchDraft('ropeConfiguration', 'maxPull', Number(e.target.value))} />
                </Field>
                <Field label="Pull sensitivity">
                  <input className="input" type="number" step="0.1" value={rope.pullSensitivity} onChange={(e) => patchDraft('ropeConfiguration', 'pullSensitivity', Number(e.target.value))} />
                </Field>
                <Field label="Pull threshold">
                  <input className="input" type="number" value={rope.pullThreshold} onChange={(e) => patchDraft('ropeConfiguration', 'pullThreshold', Number(e.target.value))} />
                </Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rope.springBack !== false} onChange={(e) => patchDraft('ropeConfiguration', 'springBack', e.target.checked)} /> Spring-back behavior</label>
              </div>
            )}

            {tab === 'interaction' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Interaction type">
                  <select className="input" value={interaction.interactionType} onChange={(e) => patchDraft('interactionConfiguration', 'interactionType', e.target.value)}>
                    <option value="both">Pull and click</option>
                    <option value="pull">Pull to trigger</option>
                    <option value="click">Click activation</option>
                  </select>
                </Field>
                <Field label="Animation style">
                  <select className="input" value={interaction.animationStyle} onChange={(e) => patchDraft('interactionConfiguration', 'animationStyle', e.target.value)}>
                    <option value="swing">Natural swinging</option>
                    <option value="float">Float</option>
                    <option value="pulse">Pulse</option>
                    <option value="none">None</option>
                  </select>
                </Field>
                <Field label="Animation speed">
                  <input className="input" type="number" step="0.1" value={interaction.animationSpeed} onChange={(e) => patchDraft('interactionConfiguration', 'animationSpeed', Number(e.target.value))} />
                </Field>
                <Field label="Swing intensity">
                  <input className="input" type="number" step="0.1" value={interaction.swingIntensity} onChange={(e) => patchDraft('interactionConfiguration', 'swingIntensity', Number(e.target.value))} />
                </Field>
                <Field label="Linked campaign">
                  <select className="input" value={draft.campaignId || ''} onChange={(e) => patchDraftRoot('campaignId', e.target.value || null)}>
                    <option value="">Winning live campaign</option>
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(interaction.pullSound)} onChange={(e) => patchDraft('interactionConfiguration', 'pullSound', e.target.checked)} /> Pull sound</label>
              </div>
            )}

            {tab === 'display' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Widget position">
                  <select className="input" value={position.position} onChange={(e) => patchDraft('positionConfiguration', 'position', e.target.value)}>
                    <option value="top-right">Top right</option>
                    <option value="top-left">Top left</option>
                  </select>
                </Field>
                <Field label="Scale">
                  <input className="input" type="number" step="0.1" value={position.scale} onChange={(e) => patchDraft('positionConfiguration', 'scale', Number(e.target.value))} />
                </Field>
                <Field label="Rotation">
                  <input className="input" type="number" value={position.rotation} onChange={(e) => patchDraft('positionConfiguration', 'rotation', Number(e.target.value))} />
                </Field>
                <Field label="Horizontal offset">
                  <input className="input" type="number" value={position.offsetX} onChange={(e) => patchDraft('positionConfiguration', 'offsetX', Number(e.target.value))} />
                </Field>
                <Field label="Vertical offset">
                  <input className="input" type="number" value={position.offsetY} onChange={(e) => patchDraft('positionConfiguration', 'offsetY', Number(e.target.value))} />
                </Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={responsive.desktop !== false} onChange={(e) => patchDraft('responsiveConfiguration', 'desktop', e.target.checked)} /> Desktop</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={responsive.tablet !== false} onChange={(e) => patchDraft('responsiveConfiguration', 'tablet', e.target.checked)} /> Tablet</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={responsive.mobile !== false} onChange={(e) => patchDraft('responsiveConfiguration', 'mobile', e.target.checked)} /> Mobile</label>
              </div>
            )}

            <ElementPreviewEditor
              element={selected}
              widget={draft}
              device={device}
              onElementChange={setSelected}
              onWidgetChange={(next) => setWidget((prev) => (prev ? { ...prev, draft: { ...prev.draft, ...next } } : prev))}
            />
          </div>
        )}

        {(panel === 'preview' || panel === 'split') && (
          <CmsLivePreview
            previewUrl={previewUrl('/preview/interactive-widget')}
            draft={previewPayload}
            messageType="woodify-widget-draft"
            title="Storefront preview"
            device={device}
            onDeviceChange={setDevice}
            ready={ready}
            onReadyChange={setReady}
          />
        )}
      </div>
      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete element?"
        text={`“${pendingDelete?.name || 'This element'}” will be removed from the library. If it is currently used by the hanging widget, the widget will switch to a library element.`}
        onCancel={() => !deleting && setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
