import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, fileUrl } from '../lib/api'
import { Field, ErrorBox, Loading, btn, btn2, inputCls, useLoad } from '../components/ui'

const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const nextDay = (s: string) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const empty = { title: '', category_id: '', description: '', unit: 'adet', weight_info: '', price: 0, quantity: 1, ingredients: '', allergens: '',
  prepared_at: '', stt: '', tett: '', packaging: '', package_state: '', storage: '', photos: [] as string[] }

export default function ListingForm() {
  const { id } = useParams(); const nav = useNavigate()
  const cats = useLoad<any[]>(() => api('/api/categories'))
  const [f, setF] = useState<any>(empty); const [free, setFree] = useState(true); const [loading, setLoading] = useState(!!id)
  const [err, setErr] = useState(''); const [fields, setFields] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ file: File; url: string }[]>([])  // yüklemeden önce önizleme
  useEffect(() => { if (id) api<any[]>('/api/my/business/listings').then(ls => {
    const l = ls.find(x => x.id === +id); if (l) { setF({ ...empty, ...l, category_id: l.category_id, quantity: l.qty_total, prepared_at: l.prepared_at ?? '', stt: l.stt ?? '', tett: l.tett ?? '' }); setFree(l.price === 0) }
  }).catch(e => setErr(e.message)).finally(() => setLoading(false)) }, [id])
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const pick = (files: FileList | null) => { if (!files) return; setPending([...pending, ...[...files].map(file => ({ file, url: URL.createObjectURL(file) }))].slice(0, 5 - f.photos.length)) }
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setFields({}); setBusy(true)
    if (!f.package_state) { setErr('Ambalaj durumunu (açık / kapalı) seçin.'); setBusy(false); return }
    try {
      const photos = [...f.photos]
      for (const p of pending) { const fd = new FormData(); fd.append('file', p.file); photos.push((await api<{ url: string }>('/api/uploads', { form: fd })).url) }
      const nz = (v: string) => v || null
      const body = { title: f.title, category_id: +f.category_id, description: f.description, unit: f.unit, weight_info: f.weight_info,
        price: free ? 0 : +f.price, quantity: +f.quantity, ingredients: f.ingredients, allergens: f.allergens, prepared_at: nz(f.prepared_at), stt: nz(f.stt), tett: nz(f.tett),
        packaging: f.packaging, package_state: f.package_state, storage: f.storage, photos }
      await api(id ? `/api/listings/${id}` : '/api/listings', { method: id ? 'PUT' : 'POST', body })
      nav('/isletme-paneli')
    } catch (x) { setErr((x as ApiError).message); setFields((x as ApiError).fields ?? {}) } finally { setBusy(false) }
  }
  if (loading) return <Loading />
  const er = (k: string) => fields[k]
  return (
    <form onSubmit={submit} className="max-w-xl space-y-3">
      <h1 className="text-xl font-bold">{id ? 'İlanı düzenle' : 'Yeni ilan'}</h1>
      <p className="text-sm text-neutral-600">İlan yayınlanmadan önce yönetici onayına gider. <span className="text-danger">*</span> zorunlu alan.</p>
      {err && <ErrorBox error={err} />}
      <Field label="Ürün başlığı" required error={er('title')}><input required className={inputCls} value={f.title} onChange={set('title')} /></Field>
      <Field label="Kategori" required error={er('category_id')}><select required className={inputCls} value={f.category_id} onChange={set('category_id')}><option value="">Seçin</option>{cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Açıklama"><textarea rows={3} className={inputCls} value={f.description} onChange={set('description')} /></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Miktar" required error={er('quantity')}><input type="number" min={1} required className={inputCls} value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Birim"><select className={inputCls} value={f.unit} onChange={set('unit')}><option>adet</option><option>paket</option><option>porsiyon</option></select></Field>
        <Field label="Gramaj"><input className={inputCls} value={f.weight_info} onChange={set('weight_info')} placeholder="500 g" /></Field></div>
      <fieldset className="border rounded-md p-3 space-y-2"><legend className="px-1 text-sm font-semibold">Fiyat</legend>
        <label className="flex items-center gap-2"><input type="radio" checked={free} onChange={() => setFree(true)} />Ücretsiz (bağış)</label>
        <label className="flex items-center gap-2"><input type="radio" checked={!free} onChange={() => setFree(false)} />Ücretli (ödeme işletmede)</label>
        {!free && <Field label="Birim fiyat (₺)" required error={er('price')}><input type="number" min={0.01} step="0.01" required className={inputCls} value={f.price} onChange={set('price')} /></Field>}</fieldset>
      <Field label="Malzemeler"><input className={inputCls} value={f.ingredients} onChange={set('ingredients')} /></Field>
      <Field label="Alerjen bilgisi"><input className={inputCls} value={f.allergens} onChange={set('allergens')} placeholder="gluten, süt, fındık..." /></Field>
      <div className="grid sm:grid-cols-3 gap-2">
        <Field label="Hazırlanma/paketlenme tarihi" error={er('prepared_at')}><input type="date" max={todayStr()} className={inputCls} value={f.prepared_at} onChange={set('prepared_at')} /></Field>
        <Field label="Son Tüketim Tarihi (STT)" error={er('stt')}><input type="date" min={f.prepared_at ? nextDay(f.prepared_at) > todayStr() ? nextDay(f.prepared_at) : todayStr() : todayStr()} className={inputCls} value={f.stt} onChange={set('stt')} /></Field>
        <Field label="Tavsiye Edilen Tüketim Tarihi (TETT)" error={er('tett')}><input type="date" min={f.prepared_at ? nextDay(f.prepared_at) > todayStr() ? nextDay(f.prepared_at) : todayStr() : todayStr()} className={inputCls} value={f.tett} onChange={set('tett')} /></Field></div>
      <p className="text-xs text-neutral-600">STT ve TETT farklıdır; en az birini girin. Tarih bugünden önce olamaz ve hazırlanma tarihinden sonra olmalıdır. Son tüketim günü bitince ilan otomatik kaldırılır; ayrıca teslim tarihi girmeniz gerekmez.</p>
      <fieldset className="border rounded-md p-3 space-y-2"><legend className="px-1 text-sm font-semibold">Ambalaj durumu <span className="text-danger">*</span></legend>
        <div className="flex gap-4">
          <label className="flex items-center gap-2"><input type="radio" name="ps" checked={f.package_state === 'closed'} onChange={() => setF({ ...f, package_state: 'closed' })} />Kapalı (ağzı açılmamış)</label>
          <label className="flex items-center gap-2"><input type="radio" name="ps" checked={f.package_state === 'open'} onChange={() => setF({ ...f, package_state: 'open' })} />Açık</label></div>
        <Field label="Ambalaj notu (isteğe bağlı)"><input className={inputCls} value={f.packaging} onChange={set('packaging')} placeholder="Kağıt torba, vakumlu..." /></Field></fieldset>
      <Field label="Saklama koşulları"><input className={inputCls} value={f.storage} onChange={set('storage')} /></Field>
      <div><span className="text-sm font-medium">Fotoğraflar (en fazla 5, JPG/PNG/WEBP, 3 MB)</span>
        <div className="flex gap-2 flex-wrap my-2">
          {f.photos.map((p: string) => <div key={p} className="relative"><img src={fileUrl(p)} alt="" className="h-20 w-20 object-cover rounded" /><button type="button" aria-label="Fotoğrafı kaldır" className="absolute -top-1 -right-1 bg-danger text-white rounded-full w-5 h-5 text-xs" onClick={() => setF({ ...f, photos: f.photos.filter((x: string) => x !== p) })}>×</button></div>)}
          {pending.map(p => <div key={p.url} className="relative"><img src={p.url} alt="Önizleme" className="h-20 w-20 object-cover rounded border-2 border-warn" /><button type="button" aria-label="Fotoğrafı kaldır" className="absolute -top-1 -right-1 bg-danger text-white rounded-full w-5 h-5 text-xs" onClick={() => setPending(pending.filter(x => x !== p))}>×</button></div>)}</div>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => pick(e.target.files)} aria-label="Fotoğraf seç" />
        {pending.length > 0 && <p className="text-xs text-neutral-600">Turuncu çerçeveli fotoğraflar kaydedince yüklenecek.</p>}</div>
      <div className="flex gap-2"><button className={btn} disabled={busy}>{busy ? 'Kaydediliyor...' : 'Kaydet ve onaya gönder'}</button><button type="button" className={btn2} onClick={() => nav('/isletme-paneli')}>Vazgeç</button></div>
    </form>)
}
