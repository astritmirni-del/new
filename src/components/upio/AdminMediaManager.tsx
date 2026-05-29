import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function AdminMediaManager() {
  const [loading, setLoading] = useState(true);
  const [banners, setBanners] = useState<any[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const token = await supabase.auth.getSession();
      const auth = token.data.session?.access_token;
      const res = await fetch('/api/admin/media', { headers: { Authorization: auth ? `Bearer ${auth}` : '' } });
      if (!res.ok) throw new Error('Failed to load admin data');
      const json = await res.json();
      setBanners(json.banners || []);
      setPromotions(json.promotions || []);
      setCategories(json.categories || []);
      setBusinesses(json.businesses || []);
    } catch (e) {
      toast.error(String(e));
    } finally { setLoading(false); }
  };

  useEffect(() => { void fetchAll(); }, []);

  const uploadFile = async (file: File) => {
    const key = `media/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage.from('media').upload(key, file, { cacheControl: '3600', upsert: false });
    if (error) throw error;
    const pub = await supabase.storage.from('media').getPublicUrl(key);
    // getPublicUrl returns { data: { publicUrl } }
    // or { data: { publicURL } } depending on SDK; handle both
    const publicUrl = (pub as any).data?.publicUrl ?? (pub as any).data?.publicURL ?? null;
    return publicUrl;
  };

  const saveBanner = async (b: any) => {
    try {
      setLoading(true);
      const token = await supabase.auth.getSession();
      const auth = token.data.session?.access_token;
      const resp = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth ? `Bearer ${auth}` : '' }, body: JSON.stringify({ action: 'upsert', entity: 'banners', payload: b }) });
      if (!resp.ok) throw new Error('Save failed');
      toast.success('Saved');
      await fetchAll();
    } catch (e) { toast.error(String(e)); } finally { setLoading(false); }
  };

  const onFileChange = async (file: File, target: (url: string) => void) => {
    try {
      const url = await uploadFile(file);
      if (url) target(String(url));
      toast.success('Uploaded');
    } catch (e) { toast.error(String(e)); }
  };

  if (loading) return <div className="p-5">Ngarkoj...</div>;

  return (
    <div className="p-5 space-y-6">
      <h2 className="text-lg font-extrabold">Super Admin — Media</h2>

      <section>
        <h3 className="font-bold mb-2">Banners</h3>
        <div className="space-y-3">
          {banners.map((b) => (
            <div key={b.id} className="p-3 bg-card rounded-lg shadow-sm">
              <div className="flex items-center gap-3">
                <img src={b.image_url || ''} className="w-24 h-16 object-cover rounded" alt={b.title} />
                <div className="flex-1">
                  <input defaultValue={b.title} onBlur={(e) => { b.title = e.target.value; }} className="w-full mb-1" />
                  <input defaultValue={b.subtitle || ''} onBlur={(e) => { b.subtitle = e.target.value; }} className="w-full mb-1 text-sm" />
                  <div className="flex items-center gap-2 mt-2">
                    <input type="file" onChange={(ev) => ev.target.files && onFileChange(ev.target.files[0], (u) => { b.image_url = u; })} />
                    <button onClick={() => void saveBanner(b)} className="px-3 py-1 rounded bg-primary text-white">Save</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-bold mb-2">Bizneset</h3>
        <div className="grid grid-cols-1 gap-3">
          {businesses.map((c) => (
            <div key={c.id} className="p-3 bg-card rounded-lg shadow-sm">
              <div className="flex items-center gap-3">
                <img src={c.cover_url || ''} className="w-28 h-20 object-cover rounded-lg" alt={c.name} />
                <div className="flex-1">
                  <div className="font-bold mb-1">{c.name} · <span className="text-xs text-muted-foreground">{c.city}</span></div>
                  <div className="flex items-center gap-2">
                    <input type="file" onChange={(ev) => ev.target.files && onFileChange(ev.target.files[0], (u) => { c.cover_url = u; })} />
                    <button onClick={async () => {
                      try {
                        setLoading(true);
                        const token = await supabase.auth.getSession();
                        const auth = token.data.session?.access_token;
                        const resp = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth ? `Bearer ${auth}` : '' }, body: JSON.stringify({ action: 'upsert', entity: 'businesses', payload: c }) });
                        if (!resp.ok) throw new Error('Save failed');
                        toast.success('Saved');
                        await fetchAll();
                      } catch (e) { toast.error(String(e)); } finally { setLoading(false); }
                    }} className="px-3 py-1 rounded bg-primary text-white">Save</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-bold mb-2">Promotions</h3>
        <div className="space-y-3">
          {promotions.map((p) => (
            <div key={p.id} className="p-3 bg-card rounded-lg shadow-sm">
              <div className="flex items-center gap-3">
                <img src={p.image_url || ''} className="w-28 h-16 object-cover rounded" alt={p.title} />
                <div className="flex-1">
                  <input defaultValue={p.title} onBlur={(e) => { p.title = e.target.value; }} className="w-full mb-1" />
                  <input defaultValue={p.discount_percent ?? 0} onBlur={(e) => { p.discount_percent = Number(e.target.value); }} className="w-20 mb-1 text-sm" />
                  <div className="flex items-center gap-2 mt-2">
                    <input type="file" onChange={(ev) => ev.target.files && onFileChange(ev.target.files[0], (u) => { p.image_url = u; })} />
                    <button onClick={async () => {
                      try {
                        setLoading(true);
                        const token = await supabase.auth.getSession();
                        const auth = token.data.session?.access_token;
                        const resp = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: auth ? `Bearer ${auth}` : '' }, body: JSON.stringify({ action: 'upsert', entity: 'promotions', payload: p }) });
                        if (!resp.ok) throw new Error('Save failed');
                        toast.success('Saved');
                        await fetchAll();
                      } catch (e) { toast.error(String(e)); } finally { setLoading(false); }
                    }} className="px-3 py-1 rounded bg-primary text-white">Save</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-bold mb-2">Categories</h3>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((c) => (
            <div key={c.slug} className="p-3 bg-card rounded-lg shadow-sm">
              <div className="flex items-center gap-3">
                <img src={c.image_url || ''} className="w-20 h-20 object-cover rounded-lg" alt={c.slug} />
                <div className="flex-1">
                  <input defaultValue={c.name_sq || c.name_en || ''} onBlur={(e) => { c.name_sq = e.target.value; }} className="w-full mb-1" />
                  <div className="flex items-center gap-2">
                    <input type="file" onChange={(ev) => ev.target.files && onFileChange(ev.target.files[0], (u) => { c.image_url = u; })} />
                    <button onClick={() => void fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upsert', entity: 'categories', payload: c }) }).then(() => fetchAll())} className="px-3 py-1 rounded bg-primary text-white">Save</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}

export default AdminMediaManager;
