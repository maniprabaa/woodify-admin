import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';
import Img from '../components/Img';
import { ImageInput, TagsInput } from '../components/FormModal';
import { getSiteUrl } from '../lib/site';

const WOODS = ['White Oak', 'Black Walnut', 'Teak', 'Cherry', 'Ash', 'Cedar', 'Mango', 'Pine', 'Bamboo', 'Rosewood'];

const AVAILABILITY = [
  { value: 'IN_STOCK', label: 'In stock' },
  { value: 'MADE_TO_ORDER', label: 'Made to order' },
  { value: 'OUT_OF_STOCK', label: 'Out of stock' },
];

const SECTIONS = [
  { id: 'basics', label: 'Basics' },
  { id: 'materials', label: 'Materials' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'english', label: 'English' },
  { id: 'tamil', label: 'Tamil' },
  { id: 'images', label: 'Images' },
  { id: 'visibility', label: 'Visibility' },
];

const AVAIL_CLASS = {
  IN_STOCK: 'bg-moss text-cream',
  MADE_TO_ORDER: 'bg-oak text-cream',
  OUT_OF_STOCK: 'bg-walnut/80 text-cream',
};

function blank() {
  return {
    name: '',
    category: '',
    material: '',
    wood: '',
    availability: 'MADE_TO_ORDER',
    displayOrder: 0,
    stock: 0,
    price: '',
    salePrice: '',
    displayPrice: false,
    dimensions: '',
    finish: '',
    shortDescription: '',
    description: '',
    nameTa: '',
    shortDescriptionTa: '',
    descriptionTa: '',
    features: [],
    images: [],
    primaryImage: '',
    featured: false,
    homepageVisible: true,
    active: true,
  };
}

function docToForm(doc) {
  const ta = doc?.translations?.ta || {};
  const category = doc?.category;
  return {
    name: doc?.name || '',
    category: typeof category === 'object' ? category?._id || '' : category || '',
    material: doc?.material || '',
    wood: doc?.wood || '',
    availability: doc?.availability || 'MADE_TO_ORDER',
    displayOrder: doc?.displayOrder ?? 0,
    stock: doc?.stock ?? 0,
    price: doc?.price ?? '',
    salePrice: doc?.salePrice ?? '',
    displayPrice: !!doc?.displayPrice,
    dimensions: doc?.dimensions || '',
    finish: doc?.finish || '',
    shortDescription: doc?.shortDescription || '',
    description: doc?.description || '',
    nameTa: ta.name || '',
    shortDescriptionTa: ta.shortDescription || '',
    descriptionTa: ta.description || '',
    features: Array.isArray(doc?.features) ? doc.features : [],
    images: Array.isArray(doc?.images) ? doc.images : [],
    primaryImage: doc?.primaryImage || '',
    featured: !!doc?.featured,
    homepageVisible: doc?.homepageVisible !== false,
    active: doc?.active !== false,
  };
}

function toPayload(values) {
  const num = (n) => (n === '' || n === null || n === undefined ? null : Number(n));
  return {
    ...values,
    name: values.name.trim(),
    material: values.material.trim(),
    finish: values.finish.trim(),
    dimensions: values.dimensions.trim(),
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    nameTa: values.nameTa.trim(),
    shortDescriptionTa: values.shortDescriptionTa.trim(),
    descriptionTa: values.descriptionTa.trim(),
    displayOrder: num(values.displayOrder) ?? 0,
    stock: num(values.stock) ?? 0,
    price: num(values.price) ?? 0,
    salePrice: num(values.salePrice),
  };
}

function Field({ label, required, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">
        {label}
        {required ? ' *' : ''}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs font-normal normal-case tracking-normal text-bark/50">{hint}</span> : null}
    </label>
  );
}

function Section({ id, title, hint, children }) {
  return (
    <section id={id} className="card scroll-mt-28 p-5 md:p-6">
      <div className="mb-5">
        <h2 className="font-serif text-2xl">{title}</h2>
        {hint ? <p className="mt-1 max-w-2xl text-sm text-bark/60">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function CheckCard({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-walnut/10 bg-sand/40 p-4 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-oak" />
      <span>
        <span className="block font-medium">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs text-bark/55">{hint}</span> : null}
      </span>
    </label>
  );
}

function LivePreview({ values, categoryName, slug }) {
  const img = values.primaryImage || (Array.isArray(values.images) && values.images[0]) || '';
  const availability = values.availability || 'MADE_TO_ORDER';
  const availLabel = AVAILABILITY.find((a) => a.value === availability)?.label || availability;
  const showPrice = values.displayPrice && Number(values.price) > 0;
  const onSale = showPrice && values.salePrice !== '' && Number(values.salePrice) > 0 && Number(values.salePrice) < Number(values.price);
  const specs = [
    values.material && ['Material', values.material],
    values.finish && ['Finish', values.finish],
    values.dimensions && ['Dimensions', values.dimensions],
    ['Availability', availLabel],
  ].filter(Boolean);

  return (
    <div className="card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-oak">Website preview</p>
      <div className="relative mt-3 aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        {img ? <Img src={img} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-bark/40">No image yet</div>}
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold ${AVAIL_CLASS[availability] || AVAIL_CLASS.MADE_TO_ORDER}`}>
          {availLabel}
        </span>
      </div>
      <p className="mt-3 text-[10px] uppercase tracking-widest text-oak">{[categoryName, values.material || values.wood].filter(Boolean).join(' · ') || 'Woodwork'}</p>
      <p className="mt-1 font-serif text-2xl leading-snug">{values.name || 'Product name'}</p>
      {values.nameTa ? <p className="mt-1 text-sm text-bark/70">{values.nameTa}</p> : null}
      {showPrice ? (
        <p className="mt-2 text-sm font-semibold">
          {money(onSale ? values.salePrice : values.price)}
          {onSale ? <span className="ml-2 font-normal text-bark/40 line-through">{money(values.price)}</span> : null}
        </p>
      ) : (
        <p className="mt-3 inline-flex rounded-full bg-walnut px-3 py-1.5 text-xs text-cream">Enquire now</p>
      )}
      {(values.shortDescription || values.description) && (
        <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-bark/75">{values.shortDescription || values.description}</p>
      )}
      {specs.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-sand/70 p-3 text-xs">
          {specs.map(([k, v]) => (
            <div key={k}>
              <dt className="text-bark/50">{k}</dt>
              <dd className="mt-0.5 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {values.features?.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-bark/80">
          {values.features.slice(0, 6).map((f) => (
            <li key={f}>· {f}</li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
        {values.active ? <span className="rounded-full bg-moss/15 px-2 py-1 text-moss">Live</span> : <span className="rounded-full bg-red-100 px-2 py-1 text-red-700">Hidden</span>}
        {values.featured ? <span className="rounded-full bg-honey/40 px-2 py-1 text-bark">Featured</span> : null}
        {values.homepageVisible ? <span className="rounded-full bg-sand px-2 py-1 text-bark/70">Homepage</span> : null}
      </div>
      {slug ? (
        <a href={`${getSiteUrl()}/products/${slug}`} target="_blank" rel="noreferrer" className="btn-ghost mt-4 w-full justify-center text-xs">
          <ExternalLink size={14} /> Open on website
        </a>
      ) : (
        <p className="mt-4 text-xs text-bark/45">The public link is created from the product name when you save.</p>
      )}
    </div>
  );
}

export default function ProductEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [values, setValues] = useState(blank);
  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const galleryRef = useRef(null);
  const primaryRef = useRef(null);

  useEffect(() => {
    api
      .get('/categories?all=1&limit=200')
      .then((d) => setCategories(d.items || []))
      .catch(() => toast.error('Could not load categories'));
  }, []);

  useEffect(() => {
    if (isNew) return undefined;
    let cancelled = false;
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((doc) => {
        if (cancelled) return;
        setProduct(doc);
        setValues(docToForm(doc));
      })
      .catch((e) => {
        toast.error(e.message);
        navigate('/products', { replace: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, navigate]);

  const set = (key, value) => setValues((s) => ({ ...s, [key]: value }));
  const categoryName = categories.find((c) => c._id === values.category)?.name || (typeof product?.category === 'object' ? product.category?.name : '');

  async function save(e) {
    e.preventDefault();
    if (!values.name.trim()) {
      toast.error('Name is required');
      document.getElementById('basics')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!values.category) {
      toast.error('Category is required');
      document.getElementById('basics')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setSaving(true);
    try {
      const images = (await galleryRef.current?.flush?.()) ?? values.images;
      const primaryImage = (await primaryRef.current?.flush?.()) ?? values.primaryImage;
      const payload = toPayload({ ...values, images, primaryImage });
      const saved = isNew ? await api.post('/products', payload) : await api.put(`/products/${id}`, payload);
      toast.success(isNew ? 'Product created' : 'Product updated');
      if (isNew) navigate(`/products/${saved._id}`, { replace: true });
      else {
        setProduct(saved);
        setValues(docToForm(saved));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="animate-spin text-oak" />
      </div>
    );
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-bark/60 hover:text-oak">
            <ArrowLeft size={14} /> All products
          </Link>
          <h2 className="mt-2 font-serif text-3xl md:text-4xl">{isNew ? 'New product' : values.name || 'Edit product'}</h2>
          <p className="mt-1 max-w-xl text-sm text-bark/60">
            Everything the website uses for this piece: copy in English and Tamil, materials, price, photos, and where it appears.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/products" className="btn-ghost">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn-primary min-w-32">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isNew ? 'Create product' : 'Save changes'}
          </button>
        </div>
      </div>

      <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-bark/70 ring-1 ring-walnut/10">
            {s.label}
          </a>
        ))}
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[160px_minmax(0,1fr)_280px]">
        <nav className="sticky top-24 hidden space-y-1 lg:block">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="block rounded-lg px-3 py-2 text-sm text-bark/70 hover:bg-white hover:text-walnut">
              {s.label}
            </a>
          ))}
        </nav>

        <div className="space-y-5">
          <Section id="basics" title="Basics" hint="Name, category, and how this product is offered.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" required className="sm:col-span-2">
                <input required value={values.name} onChange={(e) => set('name', e.target.value)} className="input" placeholder="Teak dining table" />
              </Field>
              <Field label="Category" required>
                <select required value={values.category} onChange={(e) => set('category', e.target.value)} className="input">
                  <option value="">Select a category…</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Availability" required>
                <select value={values.availability} onChange={(e) => set('availability', e.target.value)} className="input">
                  {AVAILABILITY.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Display order" hint="Lower numbers appear first in the catalogue.">
                <input type="number" value={values.displayOrder} onChange={(e) => set('displayOrder', e.target.value)} className="input" />
              </Field>
              <Field label="Stock" hint="Internal count. The website shows availability, not this number.">
                <input type="number" min="0" value={values.stock} onChange={(e) => set('stock', e.target.value)} className="input" />
              </Field>
              {product?.slug ? (
                <Field label="Public URL" className="sm:col-span-2" hint="Updates automatically if you rename the product.">
                  <input readOnly value={`${getSiteUrl()}/products/${product.slug}`} className="input bg-sand/40 text-bark/70" />
                </Field>
              ) : null}
            </div>
          </Section>

          <Section id="materials" title="Materials and specs" hint="Shown on the product page under the description.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Material / wood" hint="What visitors see, for example “Solid teak”.">
                <input value={values.material} onChange={(e) => set('material', e.target.value)} className="input" placeholder="Solid teak" />
              </Field>
              <Field label="Wood type" hint="Older catalogue label. Material is used when both are set.">
                <select value={values.wood} onChange={(e) => set('wood', e.target.value)} className="input">
                  <option value="">Not set</option>
                  {WOODS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Finish">
                <input value={values.finish} onChange={(e) => set('finish', e.target.value)} className="input" placeholder="Natural oil" />
              </Field>
              <Field label="Dimensions">
                <input value={values.dimensions} onChange={(e) => set('dimensions', e.target.value)} className="input" placeholder="180 × 90 × 76 cm" />
              </Field>
              <Field label="Features" className="sm:col-span-2" hint="Press Enter after each feature. Shown as a checklist on the English product page.">
                <TagsInput value={values.features} onChange={(v) => set('features', v)} />
              </Field>
            </div>
          </Section>

          <Section id="pricing" title="Pricing" hint="Leave the price hidden and the site shows an enquire button instead.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Price (INR)">
                <input type="number" min="0" step="any" value={values.price} onChange={(e) => set('price', e.target.value)} className="input" placeholder="0" />
              </Field>
              <Field label="Sale price (INR)" hint="Shown only when it is lower than the regular price.">
                <input type="number" min="0" step="any" value={values.salePrice} onChange={(e) => set('salePrice', e.target.value)} className="input" placeholder="Optional" />
              </Field>
              <div className="sm:col-span-2">
                <CheckCard
                  label="Show price publicly"
                  hint="Turn this off for made-to-order pieces that should open an enquiry."
                  checked={values.displayPrice}
                  onChange={(v) => set('displayPrice', v)}
                />
              </div>
            </div>
          </Section>

          <Section id="english" title="English copy" hint="Used on the English product page and as the source for generated SEO.">
            <div className="grid gap-5">
              <Field label="Short description">
                <textarea rows={3} value={values.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} className="input resize-y" placeholder="One or two sentences for cards and the top of the page." />
              </Field>
              <Field label="Full description">
                <textarea rows={7} value={values.description} onChange={(e) => set('description', e.target.value)} className="input resize-y" placeholder="Materials, how it is made, and who it is for." />
              </Field>
            </div>
          </Section>

          <Section id="tamil" title="Tamil copy" hint="Stored separately from English. The Tamil product page only publishes when a Tamil name is filled in.">
            <div className="grid gap-5">
              <Field label="Tamil name (தமிழ்)">
                <input value={values.nameTa} onChange={(e) => set('nameTa', e.target.value)} className="input" placeholder="தேக்கு சாப்பாட்டு மேசை" />
              </Field>
              <Field label="Tamil short description">
                <textarea rows={3} value={values.shortDescriptionTa} onChange={(e) => set('shortDescriptionTa', e.target.value)} className="input resize-y" />
              </Field>
              <Field label="Tamil full description">
                <textarea rows={7} value={values.descriptionTa} onChange={(e) => set('descriptionTa', e.target.value)} className="input resize-y" />
              </Field>
            </div>
          </Section>

          <Section id="images" title="Images" hint="Paste an image address to add it. The first gallery image is the cover unless you set a primary image.">
            <div className="space-y-6">
              <Field label="Gallery">
                <ImageInput ref={galleryRef} multiple value={values.images} onChange={(v) => set('images', v)} />
              </Field>
              <Field label="Primary image" hint="Optional. Overrides the first gallery image as the cover.">
                <ImageInput ref={primaryRef} value={values.primaryImage} onChange={(v) => set('primaryImage', v)} />
              </Field>
            </div>
          </Section>

          <Section id="visibility" title="Visibility" hint="Control whether this product is live, featured, and eligible for the homepage.">
            <div className="grid gap-3">
              <CheckCard
                label="Visible on the website"
                hint="Hidden products stay in this admin list and drop off the public catalogue."
                checked={values.active}
                onChange={(v) => set('active', v)}
              />
              <CheckCard
                label="Featured on the homepage"
                hint="Also needs “Eligible for homepage” and “Visible on the website”."
                checked={values.featured}
                onChange={(v) => set('featured', v)}
              />
              <CheckCard
                label="Eligible for homepage"
                hint="Allows this product to be picked for the homepage product section."
                checked={values.homepageVisible}
                onChange={(v) => set('homepageVisible', v)}
              />
            </div>
            {!isNew && (
              <p className="mt-4 text-sm text-bark/55">
                Search title, description, and Tamil SEO are generated when you save.{' '}
                <Link to="/seo" className="font-medium text-oak hover:underline">
                  Adjust them in SEO Management
                </Link>
                .
              </p>
            )}
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <LivePreview values={values} categoryName={categoryName} slug={product?.slug} />
        </aside>
      </div>
    </form>
  );
}
