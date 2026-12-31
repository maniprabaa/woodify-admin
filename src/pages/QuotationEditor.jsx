import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, money } from '../lib/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { QuotationStatusPill } from './Quotations';

const emptyItem = () => ({
  name: '',
  description: '',
  material: '',
  dimensions: '',
  quantity: 1,
  unit: 'pcs',
  unitPrice: 0,
  discountType: 'none',
  discountValue: 0,
  taxRate: 0,
});

function dateInput(value) {
  return value ? String(value).slice(0, 10) : '';
}

export default function QuotationEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [reviseReason, setReviseReason] = useState('');
  const editable = doc?.status === 'draft';

  async function load() {
    setLoading(true);
    try {
      const data = await api.get(`/quotations/${id}`);
      setDoc(data);
      setForm({
        customer: { ...data.customer },
        quotationDate: dateInput(data.quotationDate),
        validUntil: dateInput(data.validUntil),
        expectedDate: dateInput(data.expectedDate),
        productionEstimate: data.productionEstimate || '',
        taxMode: data.taxMode || 'exclusive',
        gstRate: data.gstRate || 0,
        discountType: data.discountType || 'none',
        discountValue: data.discountValue || 0,
        shipping: data.shipping || 0,
        additionalCharges: data.additionalCharges || 0,
        additionalChargesNote: data.additionalChargesNote || '',
        terms: data.terms || '',
        notes: data.notes || '',
        internalRemarks: data.internalRemarks || '',
        preparedBy: data.preparedBy || '',
        items: (data.version?.items || []).map((item) => ({ ...item })),
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  const preview = useMemo(() => doc?.version, [doc]);

  function setCustomer(key, value) {
    setForm((f) => ({ ...f, customer: { ...f.customer, [key]: value } }));
  }
  function setItem(index, key, value) {
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)) }));
  }
  function moveItem(index, dir) {
    setForm((f) => {
      const next = [...f.items];
      const target = index + dir;
      if (target < 0 || target >= next.length) return f;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...f, items: next };
    });
  }

  async function save() {
    setBusy(true);
    try {
      const updated = await api.put(`/quotations/${id}`, form);
      setDoc(updated);
      toast.success('Draft saved');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    try {
      await api.download(`/quotations/${id}/pdf`, `${doc.quotationNumber}.pdf`);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function run(action, success) {
    setBusy(true);
    try {
      const updated = await action();
      if (updated?._id) {
        setDoc(updated);
        await load();
      }
      if (success) toast.success(success);
      if (updated?.viewUrl) {
        try { await navigator.clipboard.writeText(updated.viewUrl); toast.success('Customer link copied'); } catch { /* ignore */ }
      }
      if (updated?.email && !updated.email.ok) toast.error(updated.email.error || 'Quotation saved, but email was not delivered');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  if (loading) return <p className="text-bark/50">Loading quotation…</p>;
  if (error) return <p className="text-red-700">{error}</p>;
  if (!form) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-bark/50">{doc.quotationNumber} · Version {doc.currentVersion}</p>
          <h2 className="font-serif text-3xl">{doc.customer?.name}</h2>
          <p className="text-sm text-bark/60">Enquiry {doc.enquiryNumber || '—'} · <Link className="text-oak hover:underline" to={`/inquiries?id=${doc.enquiryId}`}>Open enquiry</Link></p>
        </div>
        <div className="ml-auto"><QuotationStatusPill status={doc.status} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-3 p-5">
          <h3 className="font-serif text-xl">Customer</h3>
          <input className="input" disabled={!editable} value={form.customer.name} onChange={(e) => setCustomer('name', e.target.value)} placeholder="Customer name" />
          <input className="input" disabled={!editable} value={form.customer.companyName} onChange={(e) => setCustomer('companyName', e.target.value)} placeholder="Company" />
          <input className="input" disabled={!editable} value={form.customer.email} onChange={(e) => setCustomer('email', e.target.value)} placeholder="Email" />
          <input className="input" disabled={!editable} value={form.customer.phone} onChange={(e) => setCustomer('phone', e.target.value)} placeholder="Phone" />
          <textarea className="input min-h-20" disabled={!editable} value={form.customer.billingAddress} onChange={(e) => setCustomer('billingAddress', e.target.value)} placeholder="Billing address" />
          <input className="input" disabled={!editable} value={form.customer.deliveryLocation} onChange={(e) => setCustomer('deliveryLocation', e.target.value)} placeholder="Delivery location" />
        </div>
        <div className="card space-y-3 p-5">
          <h3 className="font-serif text-xl">Quotation details</h3>
          <label className="grid gap-1 text-sm">Quotation date<input className="input" type="date" disabled={!editable} value={form.quotationDate} onChange={(e) => setForm({ ...form, quotationDate: e.target.value })} /></label>
          <label className="grid gap-1 text-sm">Valid until<input className="input" type="date" disabled={!editable} value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></label>
          <label className="grid gap-1 text-sm">Expected / production date<input className="input" type="date" disabled={!editable} value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} /></label>
          <input className="input" disabled={!editable} value={form.productionEstimate} onChange={(e) => setForm({ ...form, productionEstimate: e.target.value })} placeholder="Production or delivery estimate" />
          <input className="input" disabled={!editable} value={form.preparedBy} onChange={(e) => setForm({ ...form, preparedBy: e.target.value })} placeholder="Prepared by" />
          <p className="text-xs text-bark/55">Currency: INR. GST is not applied until you set a rate.</p>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <div className="flex items-center gap-3">
          <h3 className="font-serif text-xl">Items</h3>
          {editable && <button className="btn-ghost ml-auto" onClick={() => setForm({ ...form, items: [...form.items, emptyItem()] })}>Add item</button>}
        </div>
        {form.items.map((item, index) => (
          <div key={index} className="grid gap-2 rounded-2xl bg-sand/40 p-4 md:grid-cols-6">
            <input className="input md:col-span-2" disabled={!editable} value={item.name} onChange={(e) => setItem(index, 'name', e.target.value)} placeholder="Item name" />
            <input className="input" disabled={!editable} value={item.material} onChange={(e) => setItem(index, 'material', e.target.value)} placeholder="Wood / material" />
            <input className="input" disabled={!editable} value={item.dimensions} onChange={(e) => setItem(index, 'dimensions', e.target.value)} placeholder="Dimensions" />
            <input className="input" disabled={!editable} type="number" min="0.001" step="0.001" value={item.quantity} onChange={(e) => setItem(index, 'quantity', e.target.value)} placeholder="Qty" />
            <input className="input" disabled={!editable} value={item.unit} onChange={(e) => setItem(index, 'unit', e.target.value)} placeholder="Unit" />
            <input className="input" disabled={!editable} type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => setItem(index, 'unitPrice', e.target.value)} placeholder="Unit price" />
            <select className="input" disabled={!editable} value={item.discountType} onChange={(e) => setItem(index, 'discountType', e.target.value)}>
              <option value="none">No item discount</option>
              <option value="percent">Discount %</option>
              <option value="fixed">Discount amount</option>
            </select>
            <input className="input" disabled={!editable} type="number" min="0" value={item.discountValue} onChange={(e) => setItem(index, 'discountValue', e.target.value)} placeholder="Discount" />
            <input className="input" disabled={!editable} type="number" min="0" max="100" value={item.taxRate} onChange={(e) => setItem(index, 'taxRate', e.target.value)} placeholder="Item tax %" />
            <textarea className="input md:col-span-6 min-h-16" disabled={!editable} value={item.description} onChange={(e) => setItem(index, 'description', e.target.value)} placeholder="Description and custom specifications" />
            {editable && (
              <div className="flex flex-wrap gap-2 md:col-span-6">
                <button className="btn-ghost" onClick={() => moveItem(index, -1)}>Move up</button>
                <button className="btn-ghost" onClick={() => moveItem(index, 1)}>Move down</button>
                <button className="btn-ghost text-red-600" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== index) })}>Remove</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-3 p-5">
          <h3 className="font-serif text-xl">Pricing</h3>
          <select className="input" disabled={!editable} value={form.taxMode} onChange={(e) => setForm({ ...form, taxMode: e.target.value })}>
            <option value="exclusive">Tax exclusive</option>
            <option value="inclusive">Tax inclusive</option>
          </select>
          <input className="input" disabled={!editable} type="number" min="0" max="100" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} placeholder="GST %" />
          <select className="input" disabled={!editable} value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
            <option value="none">No overall discount</option>
            <option value="percent">Overall discount %</option>
            <option value="fixed">Overall discount amount</option>
          </select>
          <input className="input" disabled={!editable} type="number" min="0" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
          <input className="input" disabled={!editable} type="number" min="0" value={form.shipping} onChange={(e) => setForm({ ...form, shipping: e.target.value })} placeholder="Shipping / transport" />
          <input className="input" disabled={!editable} type="number" min="0" value={form.additionalCharges} onChange={(e) => setForm({ ...form, additionalCharges: e.target.value })} placeholder="Additional charges" />
          <input className="input" disabled={!editable} value={form.additionalChargesNote} onChange={(e) => setForm({ ...form, additionalChargesNote: e.target.value })} placeholder="Additional charges note" />
        </div>
        <div className="card space-y-2 p-5">
          <h3 className="font-serif text-xl">Totals</h3>
          <p className="text-sm text-bark/60">Saved totals are calculated by the server.</p>
          <p>Subtotal: {money(preview?.subtotal)}</p>
          <p>Discount: {money(preview?.discountAmount)}</p>
          <p>Taxable amount: {money(preview?.taxableAmount)}</p>
          <p>Tax: {money(preview?.taxAmount)}</p>
          <p>Shipping: {money(preview?.shipping)}</p>
          <p>Additional charges: {money(preview?.additionalCharges)}</p>
          <p className="font-serif text-2xl">Grand total: {money(preview?.grandTotal)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <label className="card grid gap-2 p-5 text-sm">Customer notes<textarea className="input min-h-24" disabled={!editable} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        <label className="card grid gap-2 p-5 text-sm">Terms<textarea className="input min-h-24" disabled={!editable} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} /></label>
        <label className="card grid gap-2 p-5 text-sm lg:col-span-2">Internal remarks<textarea className="input min-h-20" disabled={!editable} value={form.internalRemarks} onChange={(e) => setForm({ ...form, internalRemarks: e.target.value })} /></label>
      </div>

      {doc.response && (
        <div className="card p-5">
          <h3 className="font-serif text-xl">Customer response</h3>
          <p className="mt-2 text-sm capitalize">{String(doc.response.responseType || '').replace(/_/g, ' ')}</p>
          {doc.response.message ? <p className="mt-1 text-sm">{doc.response.message}</p> : null}
        </div>
      )}

      <div className="card p-5">
        <h3 className="font-serif text-xl">History</h3>
        <ul className="mt-3 space-y-2">
          {(doc.versions || []).map((v) => (
            <li key={v._id} className="rounded-xl bg-sand/50 p-3 text-sm">Version {v.versionNumber} · {money(v.grandTotal)} · {v.createdByName || 'Admin'}{v.revisionReason ? ` · ${v.revisionReason}` : ''}</li>
          ))}
        </ul>
        <ul className="mt-4 space-y-2">
          {(doc.activities || []).map((a, i) => (
            <li key={i} className="text-sm text-bark/70">{a.description} · {a.performedBy}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-bark/50">Email: {doc.lastEmailStatus || 'not sent'}{doc.lastEmailError ? ` · ${doc.lastEmailError}` : ''}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {editable && <button className="btn-primary" disabled={busy} onClick={save}>Save draft</button>}
        <button className="btn-ghost" onClick={downloadPdf}>Download PDF</button>
        {editable && <button className="btn-primary" disabled={busy} onClick={() => setConfirm('send')}>Send to customer</button>}
        {['sent', 'viewed'].includes(doc.status) && <button className="btn-ghost" disabled={busy} onClick={() => setConfirm('resend')}>Resend</button>}
        {['sent', 'viewed', 'revision_requested', 'expired', 'declined'].includes(doc.status) && (
          <button className="btn-ghost" disabled={busy} onClick={() => setConfirm('revise')}>Create revision</button>
        )}
        {!['accepted', 'cancelled'].includes(doc.status) && <button className="btn-ghost text-red-600" disabled={busy} onClick={() => setConfirm('cancel')}>Cancel quotation</button>}
        <button className="btn-ghost" onClick={() => navigate('/quotations')}>Back to list</button>
      </div>
      {doc.status === 'accepted' && <p className="text-sm text-bark/60">This quotation is accepted. Order conversion is reserved for a later phase.</p>}

      {confirm === 'revise' && (
        <div className="card space-y-3 p-5">
          <input className="input" value={reviseReason} onChange={(e) => setReviseReason(e.target.value)} placeholder="Revision reason" />
          <button className="btn-primary" disabled={busy} onClick={() => run(() => api.post(`/quotations/${id}/revise`, { reason: reviseReason }), 'Revision created')}>Create new version</button>
        </div>
      )}

      <ConfirmDialog open={confirm === 'send'} title="Send quotation?" text="The customer will receive a secure viewing link. After sending, this version is locked." confirmLabel="Send" onCancel={() => setConfirm(null)} onConfirm={() => run(() => api.post(`/quotations/${id}/send`, {}), 'Quotation sent')} />
      <ConfirmDialog open={confirm === 'resend'} title="Resend quotation?" text="A new secure link will be issued and the previous link will stop working." confirmLabel="Resend" onCancel={() => setConfirm(null)} onConfirm={() => run(() => api.post(`/quotations/${id}/resend`, {}), 'Quotation resent')} />
      <ConfirmDialog open={confirm === 'cancel'} title="Cancel quotation?" text="The customer link will be revoked. This cannot be undone." confirmLabel="Cancel quotation" onCancel={() => setConfirm(null)} onConfirm={() => run(() => api.post(`/quotations/${id}/cancel`, {}), 'Quotation cancelled')} />
    </div>
  );
}
