import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImagePlus, Loader2, Plus, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';
import Img from './Img';
import { getSiteUrl } from '../lib/site';
import { isGoogleImageUrl, isRemoteImageUrl, normalizeImageUrl } from '../lib/imageUrl';

function blank(fields) {
  return Object.fromEntries(
    fields.map((f) => [f.key, f.default ?? (f.type === 'checkbox' ? false : ['images', 'tags'].includes(f.type) ? [] : '')])
  );
}

function fromDoc(fields, doc) {
  const out = blank(fields);
  const ta = doc?.translations?.ta || {};
  for (const f of fields) {
    let v = doc[f.key];
    if (f.key === 'nameTa') v = ta.name;
    if (f.key === 'shortDescriptionTa') v = ta.shortDescription;
    if (f.key === 'descriptionTa') v = ta.description;
    if (v === undefined || v === null) continue;
    if (f.type === 'ref' && typeof v === 'object') v = v._id;
    out[f.key] = v;
  }
  return out;
}

function toPayload(fields, values) {
  const out = {};
  for (const f of fields) {
    let v = values[f.key];
    if (f.type === 'number' || (f.type === 'select' && typeof f.options?.[0] === 'number')) v = v === '' || v === null ? null : Number(v);
    out[f.key] = v;
  }
  return out;
}

function RefSelect({ field, value, onChange }) {
  const [opts, setOpts] = useState([]);
  useEffect(() => {
    api.get(field.endpoint).then((d) => setOpts(d.items)).catch(() => {});
  }, [field.endpoint]);
  return (
    <select required={field.required} value={value} onChange={(e) => onChange(e.target.value)} className="input">
      <option value="">Select…</option>
      {opts.map((o) => <option key={o._id} value={o._id}>{o.name || o.title}</option>)}
    </select>
  );
}

export const ImageInput = forwardRef(function ImageInput({ multiple, value, onChange }, ref) {
  const fileRef = useRef(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const list = multiple ? value || [] : value ? [value] : [];
  const pending = normalizeImageUrl(url);
  const urlRef = useRef(url);
  const listRef = useRef(list);
  const valueRef = useRef(value);

  useEffect(() => {
    listRef.current = multiple ? value || [] : value ? [value] : [];
    valueRef.current = value;
  }, [value, multiple]);

  const commit = async (raw, { silent = false } = {}) => {
    const currentList = listRef.current;
    let nextUrl = normalizeImageUrl(raw);
    if (!nextUrl) {
      if (!silent && String(raw || '').trim()) toast.error('Paste a direct image address, such as https://example.com/photo.jpg');
      return multiple ? currentList : valueRef.current || '';
    }
    if (isRemoteImageUrl(nextUrl) && !/\/uploads\//.test(nextUrl)) {
      setBusy(true);
      try {
        const imported = await api.importImage(nextUrl);
        if (imported?.url) nextUrl = imported.url;
      } catch (err) {
        if (isGoogleImageUrl(nextUrl)) {
          if (!silent) toast.error(err.message || 'Could not import that Google image link');
          return multiple ? currentList : valueRef.current || '';
        }
      } finally {
        setBusy(false);
      }
    }
    const next = multiple ? (currentList.includes(nextUrl) ? currentList : [...currentList, nextUrl]) : nextUrl;
    listRef.current = multiple ? next : [next];
    valueRef.current = multiple ? valueRef.current : next;
    onChange(next);
    urlRef.current = '';
    setUrl('');
    return next;
  };

  useImperativeHandle(ref, () => ({
    async flush() {
      if (!String(urlRef.current || '').trim()) return multiple ? listRef.current : valueRef.current || '';
      return commit(urlRef.current, { silent: true });
    },
  }));

  const removeAt = (i) => onChange(multiple ? list.filter((_, k) => k !== i) : '');

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await api.upload(file);
      commit(uploaded.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <AnimatePresence>
          {list.map((src, i) => (
            <motion.div key={src + i} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="group relative">
              <Img src={src} className="h-20 w-20 rounded-xl object-cover ring-1 ring-walnut/10" />
              <button type="button" onClick={() => removeAt(i)} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-red-500 text-white opacity-0 shadow transition group-hover:opacity-100" aria-label="Remove image">
                <X size={12} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {pending && !list.includes(pending) ? (
          <div className="relative">
            <Img src={pending} className="h-20 w-20 rounded-xl object-cover ring-1 ring-oak/40" />
          </div>
        ) : null}
        {(multiple || !list.length) && (
          <button type="button" onClick={() => fileRef.current?.click()} className="grid h-20 w-20 place-items-center rounded-xl border-2 border-dashed border-walnut/20 text-bark/50 transition hover:border-oak hover:text-oak">
            {busy ? <Loader2 className="animate-spin" size={20} /> : <ImagePlus size={20} />}
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
      <div className="mt-3 flex gap-2">
        <input
          value={url}
          onChange={(e) => {
            urlRef.current = e.target.value;
            setUrl(e.target.value);
          }}
          placeholder="Paste an image address, then click Add"
          className="input"
          onPaste={(e) => {
            const text = e.clipboardData?.getData('text') || '';
            if (!normalizeImageUrl(text)) return;
            e.preventDefault();
            commit(text);
          }}
          onBlur={() => {
            if (url.trim()) commit(url);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit(url);
            }
          }}
        />
        <button type="button" onClick={() => commit(url)} className="btn-ghost"><Upload size={14} /> Add</button>
      </div>
    </div>
  );
});

export function TagsInput({ value = [], onChange }) {
  const [t, setT] = useState('');
  const add = () => { if (t.trim()) { onChange([...value, t.trim()]); setT(''); } };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        <AnimatePresence>
          {value.map((tag, i) => (
            <motion.span key={tag + i} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              className="flex items-center gap-1 rounded-full bg-sand px-3 py-1 text-xs font-medium">
              {tag}
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remove ${tag}`}><X size={12} /></button>
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className="flex gap-2">
        <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Type and press Enter" className="input"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" onClick={add} className="btn-ghost"><Plus size={14} /></button>
      </div>
    </div>
  );
}

const AVAIL_LABEL = {
  IN_STOCK: 'In Stock',
  MADE_TO_ORDER: 'Made to Order',
  OUT_OF_STOCK: 'Out of Stock',
};
const AVAIL_CLASS = {
  IN_STOCK: 'bg-moss text-cream',
  MADE_TO_ORDER: 'bg-oak text-cream',
  OUT_OF_STOCK: 'bg-walnut/80 text-cream',
};

function ResourceLivePreview({ values, kind }) {
  if (kind === 'product') {
    const img = Array.isArray(values.images) && values.images[0] ? values.images[0] : values.primaryImage;
    const availability = values.availability || 'MADE_TO_ORDER';
    return (
      <div className="rounded-2xl border border-walnut/10 bg-white p-4 shadow-sm">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-oak">Live card preview</p>
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
          {img ? <Img src={img} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-bark/40">No image</div>}
          <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold ${AVAIL_CLASS[availability] || AVAIL_CLASS.MADE_TO_ORDER}`}>
            {AVAIL_LABEL[availability] || availability}
          </span>
        </div>
        <p className="mt-3 text-[10px] uppercase tracking-widest text-oak">{values.material || values.wood || 'Woodwork'}</p>
        <p className="mt-1 font-serif text-lg leading-snug">{values.name || 'Product name'}</p>
        {values.displayPrice && Number(values.price) > 0 ? (
          <p className="mt-1 text-sm font-semibold">{money(values.price)}</p>
        ) : (
          <p className="mt-2 inline-flex rounded-full bg-walnut px-3 py-1.5 text-xs text-cream">Enquire Now</p>
        )}
      </div>
    );
  }

  if (kind === 'category') {
    return (
      <div className="rounded-2xl border border-walnut/10 bg-white p-4 shadow-sm">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-oak">Live card preview</p>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand">
          {values.image ? (
            <Img src={values.image} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-xs text-bark/40">No cover image</div>
          )}
        </div>
        <p className="mt-3 font-serif text-xl">{values.name || 'Category name'}</p>
        <p className="mt-1 line-clamp-2 text-xs text-bark/65">{values.description || 'Description appears here.'}</p>
      </div>
    );
  }

  return null;
}

function detectPreviewKind(fields) {
  const keys = new Set(fields.map((f) => f.key));
  if (keys.has('availability') && keys.has('images')) return 'product';
  if (keys.has('showOnHome') && keys.has('linkType')) return 'category';
  return null;
}

export default function FormModal({ open, title, fields, initial, onClose, onSubmit }) {
  const [values, setValues] = useState(() => blank(fields));
  const [saving, setSaving] = useState(false);
  const previewKind = detectPreviewKind(fields);

  useEffect(() => {
    if (open) setValues(initial?._id ? fromDoc(fields, initial) : blank(fields));
  }, [open, initial, fields]);

  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(toPayload(fields, values));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex justify-end bg-walnut/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.form
            onSubmit={submit}
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
            className={`flex h-full w-full flex-col bg-[#faf7f2] shadow-2xl ${previewKind ? 'max-w-4xl' : 'max-w-2xl'}`}
          >
            <div className="flex items-center justify-between border-b border-walnut/10 px-6 py-5">
              <h2 className="font-serif text-2xl">{title}</h2>
              <button type="button" onClick={onClose} className="rounded-lg p-2 transition hover:rotate-90 hover:bg-sand" aria-label="Close"><X size={18} /></button>
            </div>

            <div className={`flex-1 overflow-y-auto ${previewKind ? 'grid gap-6 p-6 lg:grid-cols-[1fr_240px]' : 'p-6'}`}>
              <div className="grid grid-cols-2 content-start gap-5">
                {fields.map((f, i) => (
                  <motion.div key={f.key} className={f.span === 2 ? 'col-span-2' : 'col-span-2 sm:col-span-1'}
                    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.03 }}>
                    {f.type === 'checkbox' ? (
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-walnut/10 bg-white p-3.5 text-sm">
                        <input type="checkbox" checked={!!values[f.key]} onChange={(e) => set(f.key, e.target.checked)} className="h-4 w-4 accent-oak" />
                        {f.label}
                      </label>
                    ) : (
                      <label className="block">
                        <span className="label">{f.label}{f.required && ' *'}</span>
                        {f.type === 'textarea' ? (
                          <textarea rows={4} required={f.required} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className="input resize-none" />
                        ) : f.type === 'select' ? (
                          <select value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className="input">
                            <option value="">Select…</option>
                            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        ) : f.type === 'ref' ? (
                          <RefSelect field={f} value={values[f.key] ?? ''} onChange={(v) => set(f.key, v)} />
                        ) : f.type === 'image' || f.type === 'images' ? (
                          <ImageInput multiple={f.type === 'images'} value={values[f.key]} onChange={(v) => set(f.key, v)} />
                        ) : f.type === 'tags' ? (
                          <TagsInput value={values[f.key]} onChange={(v) => set(f.key, v)} />
                        ) : (
                          <input type={f.type === 'number' ? 'number' : 'text'} step={f.step || 'any'} required={f.required} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className="input" />
                        )}
                      </label>
                    )}
                  </motion.div>
                ))}
              </div>

              {previewKind && (
                <div className="lg:sticky lg:top-0 lg:self-start">
                  <ResourceLivePreview values={values} kind={previewKind} />
                  {previewKind === 'product' && initial?.slug && (
                    <a
                      href={`${getSiteUrl()}/products/${initial.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-ghost mt-3 w-full justify-center text-xs"
                    >
                      Open on website
                    </a>
                  )}
                  {previewKind === 'category' && (
                    <a
                      href={`${getSiteUrl()}/products${initial?.slug ? `?category=${initial.slug}` : ''}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-ghost mt-3 w-full justify-center text-xs"
                    >
                      Open on website
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-walnut/10 px-6 py-4">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button disabled={saving} className="btn-primary min-w-28">
                {saving && <Loader2 size={16} className="animate-spin" />} Save
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
