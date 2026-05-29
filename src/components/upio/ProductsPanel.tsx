import { useEffect, useMemo, useState } from "react";
import { Plus, Edit3, Trash2, Save, X, Package, ImageIcon, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

export type Product = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  image_urls?: string[] | null;
  category: string | null;
  stock: number | null;
  is_active: boolean;
  sort_order: number;
};

export function ProductsPanel({ businessId, canEdit = true }: { businessId: string; canEdit?: boolean }) {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [tableErrorMsg, setTableErrorMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("business_products" as never)
      .select("*")
      .eq("business_id", businessId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      const m = String(error.message || error).toLowerCase();
      const isMissing = m.includes("relation") || m.includes("does not exist") || m.includes("permission") || m.includes("not found");
      if (isMissing) {
        setTableMissing(true);
        setTableErrorMsg(String(error.message || error));
      } else {
        toast.error(String(error.message || error));
      }
    }
    setItems((data as unknown as Product[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { void load(); }, [businessId]);

  const groupedItems = useMemo(() => {
    return items.reduce<Record<string, Product[]>>((result, item) => {
      const key = item.category?.trim() || "Të gjitha produktet";
      if (!result[key]) result[key] = [];
      result[key].push(item);
      return result;
    }, {});
  }, [items]);

  const categoryOrder = useMemo(() => {
    const categories = Object.keys(groupedItems);
    return categories.sort((a, b) => {
      if (a === "Të gjitha produktet") return -1;
      if (b === "Të gjitha produktet") return 1;
      return a.localeCompare(b);
    });
  }, [groupedItems]);

  const save = async () => {
    if (!editing) return;
    if (!editing.name || editing.name.trim().length < 2) return toast.error("Emri është i nevojshëm");
    const existingUrls = (editing as Product & { image_urls?: string[] }).image_urls;
    const urls: string[] = existingUrls && existingUrls.length ? existingUrls : editing.image_url ? [editing.image_url] : [];
    const payload: Record<string, unknown> = {
      business_id: businessId,
      name: editing.name.trim(),
      description: editing.description || null,
      price: Number(editing.price ?? 0),
      image_url: urls[0] || null,
      image_urls: urls,
      category: editing.category || null,
      stock: editing.stock != null && editing.stock !== ("" as unknown as number) ? Number(editing.stock) : null,
      is_active: editing.is_active ?? true,
      sort_order: Number(editing.sort_order ?? 0),
    };
    let error;
    if (editing.id) {
      ({ error } = await (supabase.from("business_products" as never) as any).update(payload).eq("id", editing.id));
    } else {
      ({ error } = await (supabase.from("business_products" as never) as any).insert([payload]));
    }
    if (error) return toast.error(error.message);
    toast.success("U ruajt");
    setEditing(null);
    void load();
  };

  const remove = async (id: string) => {
    if (!confirm("Fshij këtë produkt?")) return;
    const { error } = await supabase.from("business_products" as never).delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("U fshi");
    void load();
  };

  const toggleActive = async (p: Product) => {
    const { error } = await (supabase.from("business_products" as never) as any).update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return toast.error(error.message);
    void load();
  };

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return toast.error("Vetëm imazhe");
    if (list.some((f) => f.size > 5 * 1024 * 1024)) return toast.error("Maksimumi 5MB për foto");
    setUploadingImage(true);
    const existing = ((editing as Product & { image_urls?: string[] })?.image_urls ?? (editing?.image_url ? [editing.image_url] : [])) as string[];
    if (existing.length + list.length > 8) {
      setUploadingImage(false);
      return toast.error("Maksimumi 8 foto për produkt");
    }
    const uploaded: string[] = [];
    try {
      for (const file of list) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${businessId}/product-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
        const { error } = await supabase.storage.from("business-covers").upload(path, file, {
          upsert: true,
          contentType: file.type,
        });
        if (error) throw error;
        const { data } = supabase.storage.from("business-covers").getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      const next = [...existing, ...uploaded];
      setEditing({
        ...editing,
        image_url: next[0] ?? null,
        image_urls: next,
      } as Partial<Product>);
      toast.success(`${uploaded.length} foto u ngarkuan`);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      {tableMissing && (
        <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200 mb-3 text-sm">
          <p className="font-bold">Database table missing: business_products</p>
          <p className="text-xs text-muted-foreground mt-1 mb-2">The `business_products` table is not available in your database or there are permission issues. To enable product management, run the migration:</p>
          <pre className="text-xs bg-background p-2 rounded"><a href="/supabase/migrations/20260525_add_business_products.sql" className="text-primary underline">supabase/migrations/20260525_add_business_products.sql</a></pre>
          <p className="text-xs mt-2">After applying migrations (e.g., `npx supabase db push` or your deployment process), reload this page.</p>
          {tableErrorMsg && <details className="mt-2 text-[11px] text-muted-foreground"><summary>Error details</summary><pre className="whitespace-pre-wrap">{tableErrorMsg}</pre></details>}
        </div>
      )}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-extrabold flex items-center gap-1.5">
          <Package className="w-4 h-4" /> Produktet ({items.length})
        </h3>
        {canEdit && (
          <button onClick={() => setEditing({ name: "", price: 0, is_active: true })}
            className="text-xs px-2.5 py-1 rounded-lg bg-primary text-primary-foreground inline-flex items-center gap-1">
            <Plus className="w-3 h-3" /> Shto produkt
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground text-center py-6">Po ngarkohet...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Asnjë produkt ende.</p>
      ) : canEdit ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((p) => (
            <div key={p.id} className={`p-2 rounded-xl border ${p.is_active ? "bg-background border-border" : "bg-muted/30 border-border opacity-70"}`}>
              <div className="flex gap-2">
                <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
                  {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{p.name}</p>
                  {p.category && <p className="text-[10px] text-muted-foreground">{p.category}</p>}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-extrabold text-emerald-700">{formatMKD(Number(p.price), 0)}</span>
                    {p.stock != null && <span className="text-[10px] text-muted-foreground">Stok: {p.stock}</span>}
                  </div>
                  {p.description && <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{p.description}</p>}
                </div>
              </div>
              <div className="flex gap-1 mt-2">
                <button onClick={() => setEditing(p)} className="flex-1 text-[10px] px-2 py-1 rounded bg-muted inline-flex items-center justify-center gap-1">
                  <Edit3 className="w-3 h-3" /> Modifiko
                </button>
                <button onClick={() => void toggleActive(p)} className="text-[10px] px-2 py-1 rounded bg-muted">
                  {p.is_active ? "Çaktivizo" : "Aktivizo"}
                </button>
                <button onClick={() => void remove(p.id)} className="text-[10px] px-2 py-1 rounded bg-red-500/10 text-red-600">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {categoryOrder.map((category) => (
            <div key={category}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{category}</p>
                  <p className="text-xs text-muted-foreground">{groupedItems[category].length} produkt{groupedItems[category].length === 1 ? "" : "e"}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {groupedItems[category].map((p) => (
                  <div key={p.id} className="rounded-3xl border border-border bg-white p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-16 rounded-3xl bg-muted overflow-hidden flex items-center justify-center shrink-0">
                        {p.image_url ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" /> : <ImageIcon className="w-6 h-6 text-muted-foreground" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{p.description ?? "Pa përshkrim"}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                      <span className="font-bold text-emerald-700">{formatMKD(Number(p.price), 0)}</span>
                      <span className="text-xs text-muted-foreground">{p.stock != null ? `Stok ${p.stock}` : "Pa stok"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <>
          <div onClick={() => setEditing(null)} className="fixed inset-0 bg-black/50 z-40" />
          <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-card rounded-t-3xl z-50 border-t border-border shadow-pop p-4 pb-safe-bottom">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-extrabold">{editing.id ? "Modifiko produkt" : "Produkt i ri"}</h4>
              <button onClick={() => setEditing(null)} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              <Field label="Emri *">
                <input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm" />
              </Field>
              <Field label="Përshkrimi">
                <textarea value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={2} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm" />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Çmimi (MKD)">
                  <input type="number" min={0} value={editing.price ?? 0} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm" />
                </Field>
                <Field label="Stoku">
                  <input type="number" min={0} value={editing.stock ?? ""} onChange={(e) => setEditing({ ...editing, stock: e.target.value === "" ? null : Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm" />
                </Field>
              </div>
              <Field label="Kategori">
                <input value={editing.category ?? ""} onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm" />
              </Field>
              <Field label="Fotot e produktit (deri 8)">
                <div
                  className={`rounded-xl border-2 border-dashed p-4 transition ${dragOver ? "border-primary bg-primary-soft" : "border-border"}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files.length) void uploadFiles(e.dataTransfer.files);
                  }}
                >
                  <div className="flex flex-wrap gap-2 mb-3">
                    {(((editing as Product & { image_urls?: string[] }).image_urls ?? (editing.image_url ? [editing.image_url] : [])) as string[]).map((url, i) => (
                      <div key={url} className="relative w-16 h-16 rounded-lg overflow-hidden border">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-[10px]"
                          onClick={() => {
                            const arr = ((editing as Product & { image_urls?: string[] }).image_urls ?? []).filter((_, j) => j !== i);
                            setEditing({ ...editing, image_urls: arr, image_url: arr[0] ?? null } as Partial<Product>);
                          }}
                        >×</button>
                      </div>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border bg-background text-sm font-bold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploadingImage ? "Po ngarkohet..." : "Zgjidh ose tërhiq këtu"}
                    <input type="file" accept="image/*" multiple hidden disabled={uploadingImage}
                      onChange={(e) => e.target.files && void uploadFiles(e.target.files)} />
                  </label>
                </div>
              </Field>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={editing.is_active ?? true} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} />
                Aktiv
              </label>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setEditing(null)} className="flex-1 py-2 rounded-lg bg-secondary text-sm font-bold">Anulo</button>
              <button onClick={() => void save()} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold inline-flex items-center justify-center gap-1">
                <Save className="w-3.5 h-3.5" /> Ruaj
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
