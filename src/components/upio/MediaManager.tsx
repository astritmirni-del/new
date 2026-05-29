import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type MediaItem = { name: string; id: string; url: string | null };

export function MediaManager({ onClose, onSelect }: { onClose: () => void; onSelect?: (url: string) => void }) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      const { data } = await supabase.storage.from("media").list("", { limit: 200, sortBy: { column: "name", order: "desc" } });
      const mapped = await Promise.all((data ?? []).map(async (d) => {
        const publicUrl = (supabase.storage.from("media").getPublicUrl(d.name) as any).data?.publicUrl ?? null;
        return { name: d.name, id: d.name, url: publicUrl } as MediaItem;
      }));
      setItems(mapped);
    } catch (e) {
      toast.error("Dështoi ngarkimi i medias");
    }
  };

  useEffect(() => { void load(); }, []);

  const handleUpload = async (f: File | null) => {
    if (!f) return;
    setUploading(true);
    try {
      const path = `${Date.now()}_${f.name}`;
      const { error } = await supabase.storage.from("media").upload(path, f, { cacheControl: "3600", upsert: true });
      if (error) throw error;
      const publicUrl = (supabase.storage.from("media").getPublicUrl(path) as any).data?.publicUrl ?? null;
      setItems((s) => [{ name: path, id: path, url: publicUrl }, ...s]);
      toast.success("Ngarkimi u krye");
    } catch (e) {
      toast.error("Dështoi ngarkimi: " + (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("A jeni të sigurt që dëshironi të fshini këtë media?")) return;
    try {
      const { error } = await supabase.storage.from("media").remove([id]);
      if (error) throw error;
      setItems((s) => s.filter((i) => i.id !== id));
      toast.success("Media u fshi");
    } catch (e) {
      toast.error("Dështoi fshirja");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
      <div className="w-full max-w-4xl bg-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Media Manager</h3>
          <div className="flex items-center gap-2">
            <label className="px-3 py-2 bg-card rounded-lg cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] ?? null)} />
              {uploading ? "Ngarkoj..." : "Ngarko imazh"}
            </label>
            <button onClick={onClose} className="px-3 py-2 bg-muted rounded-lg">Mbyll</button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {items.map((it) => (
            <div key={it.id} className="border rounded-lg p-2">
              {it.url ? <img src={it.url} alt={it.name} className="w-full h-32 object-cover rounded-md mb-2" /> : <div className="w-full h-32 bg-muted rounded-md mb-2" />}
              <p className="text-xs truncate mb-2">{it.name}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(it.url ?? "");
                    toast.success("URL u kopjua");
                  }}
                  className="text-xs px-2 py-1 bg-card rounded"
                >
                  Kopjo URL
                </button>
                {onSelect && (
                  <button
                    onClick={() => {
                      if (it.url) onSelect(it.url);
                    }}
                    className="text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded"
                  >
                    Përzgjedh
                  </button>
                )}
                <button onClick={() => handleDelete(it.id)} className="text-xs px-2 py-1 bg-rose-50 text-rose-700 rounded">Fshi</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MediaManager;
