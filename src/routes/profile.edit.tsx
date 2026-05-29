import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { ArrowLeft, Camera, Loader2, MapPin, User as UserIcon, Phone as PhoneIcon, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Ndrysho profilin — UPIO" }] }),
  component: EditProfile,
});

function EditProfile() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, phone, city, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setFullName(data.full_name ?? "");
        setPhone(data.phone ?? "");
        setCity(data.city ?? "");
        setAvatarUrl(data.avatar_url ?? null);
      }
    })();
  }, [user]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!user || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (file.size > 4 * 1024 * 1024) { toast.error("Foto duhet të jetë nën 4MB"); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(pub.publicUrl);
      await supabase.from("profiles").update({ avatar_url: pub.publicUrl }).eq("id", user.id);
      toast.success("Foto u përditësua");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ngarkimi dështoi");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone, city })
      .eq("id", user.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("U ruajt"); navigate({ to: "/profile" }); }
  }

  const initial = (fullName || user?.email || "U").charAt(0).toUpperCase();

  return (
    <div className="relative min-h-[100svh] bg-background">
      <div className="mx-auto w-full max-w-[480px] min-h-[100svh] bg-background shadow-[0_0_0_1px_color-mix(in_oklch,var(--border)_70%,transparent)]">
        <header className="flex items-center gap-3 px-5 app-safe-top pb-4 border-b border-border/60">
          <Link to="/profile" className="w-10 h-10 rounded-full bg-card hairline flex items-center justify-center press-scale">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-lg font-extrabold tracking-tight">Ndrysho profilin</h1>
        </header>

        <div className="px-5 py-6 space-y-5">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-4xl font-extrabold shadow-glow overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  initial
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-foreground text-background flex items-center justify-center shadow-pop press-scale ring-4 ring-background"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            </div>
            <p className="text-xs text-muted-foreground">Prek kamerën për të ndryshuar fotografinë</p>
          </div>

          {/* Fields */}
          <div className="space-y-3">
            <Field icon={UserIcon} label="Emri i plotë" value={fullName} onChange={setFullName} placeholder="Emri Mbiemri" />
            <Field icon={PhoneIcon} label="Telefoni" value={phone} onChange={setPhone} placeholder="+389..." type="tel" />
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1 flex items-center gap-1.5 mb-1">
                <MapPin className="w-3 h-3" /> Qyteti
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-12 px-3 rounded-2xl bg-card hairline shadow-xs text-sm font-semibold"
              >
                <option value="">Zgjidh qytetin…</option>
                {NORTH_MACEDONIA_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <button
            onClick={save}
            disabled={busy}
            className="w-full py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold flex items-center justify-center gap-2 shadow-glow press-scale disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Ruaj ndryshimet
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  icon: Icon, label, value, onChange, placeholder, type = "text",
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1 flex items-center gap-1.5 mb-1">
        <Icon className="w-3 h-3" /> {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-12 px-3 rounded-2xl bg-card hairline shadow-xs text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}
