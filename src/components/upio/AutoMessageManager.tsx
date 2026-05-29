import React, { useEffect, useState } from "react";
import { MessageSquare, Save, Copy, Trash2, Plus, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AutoMessage {
  id: string;
  business_id: string;
  title: string;
  message: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface AutoMessageManagerProps {
  businessId: string;
  canEdit?: boolean;
}

export function AutoMessageManager({
  businessId,
  canEdit = true,
}: AutoMessageManagerProps) {
  const [autoMessage, setAutoMessage] = useState<AutoMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("Konfirmim i rezervimit");
  const [message, setMessage] = useState(
    "Faleminderit për rezervimin tuaj! Ne jemi të lumtur që do t'ju shërbejmë. Nëse keni ndonjë pyetje, na kontaktoni."
  );
  const [isEnabled, setIsEnabled] = useState(true);

  // Fetch existing auto message
  useEffect(() => {
    const fetchAutoMessage = async () => {
      try {
        const { data, error } = await supabase
          .from("auto_messages")
          .select("*")
          .eq("business_id", businessId)
          .maybeSingle();

        if (error && error.code !== "PGRST116") throw error;

        if (data) {
          setAutoMessage(data);
          setTitle(data.title);
          setMessage(data.message);
          setIsEnabled(data.is_enabled);
        }
      } catch (err) {
        console.error("Failed to fetch auto message", err);
        toast.error("Dështoi ngarkimi i auto-mesazhit");
      } finally {
        setLoading(false);
      }
    };

    fetchAutoMessage();
  }, [businessId]);

  const handleSave = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Titlli dhe mesazhi janë të detyrueshëm");
      return;
    }

    setSaving(true);
    try {
      if (autoMessage) {
        // Update
        const { error } = await supabase
          .from("auto_messages")
          .update({
            title,
            message,
            is_enabled: isEnabled,
            updated_at: new Date().toISOString(),
          })
          .eq("id", autoMessage.id);

        if (error) throw error;
        toast.success("Auto-mesazhi u përditësua");
      } else {
        // Create
        const { data, error } = await supabase
          .from("auto_messages")
          .insert({
            business_id: businessId,
            title,
            message,
            is_enabled: isEnabled,
          })
          .select()
          .maybeSingle();

        if (error) throw error;
        if (data) setAutoMessage(data);
        toast.success("Auto-mesazhi u krijua");
      }
    } catch (err) {
      console.error("Failed to save auto message", err);
      toast.error("Dështoi ruajtja e auto-mesazhit");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!autoMessage || !confirm("A jeni të sigurt që dëshironi ta fshini?")) return;

    try {
      const { error } = await supabase
        .from("auto_messages")
        .delete()
        .eq("id", autoMessage.id);

      if (error) throw error;

      setAutoMessage(null);
      setTitle("Konfirmim i rezervimit");
      setMessage(
        "Faleminderit për rezervimin tuaj! Ne jemi të lumtur që do t'ju shërbejmë. Nëse keni ndonjë pyetje, na kontaktoni."
      );
      setIsEnabled(true);
      toast.success("Auto-mesazhi u fshi");
    } catch (err) {
      console.error("Failed to delete auto message", err);
      toast.error("Dështoi fshirja e auto-mesazhit");
    }
  };

  const characterCount = message.length;
  const maxCharacters = 1000;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200/80">
        <MessageSquare className="w-6 h-6 text-primary" />
        <div>
          <h3 className="font-semibold text-gray-900">Auto-mesazh i Rezervimit</h3>
          <p className="text-sm text-muted-foreground">
            Mesazhi do të dërgohet automatikisht kur klienti bën një rezervim
          </p>
        </div>
      </div>

      {/* Status Alert */}
      <div
        className={`p-3 rounded-lg border flex items-start gap-3 ${
          isEnabled
            ? "bg-green-50 border-green-200"
            : "bg-amber-50 border-amber-200"
        }`}
      >
        <AlertCircle
          className={`w-5 h-5 shrink-0 mt-0.5 ${
            isEnabled ? "text-green-600" : "text-amber-600"
          }`}
        />
        <div>
          <p
            className={`text-sm font-semibold ${
              isEnabled ? "text-green-900" : "text-amber-900"
            }`}
          >
            {isEnabled ? "Aktiv" : "Inaktiv"}
          </p>
          <p
            className={`text-xs ${
              isEnabled ? "text-green-700" : "text-amber-700"
            }`}
          >
            {isEnabled
              ? "Klientët do të marrin auto-mesazhin pas konfirmimit"
              : "Klientët nuk do të marrin auto-mesazhin"}
          </p>
        </div>
      </div>

      {!canEdit && (
        <div className="p-3 rounded-lg border border-blue-200 bg-blue-50 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-900">Ju mund të shikoni vetëm auto-mesazhin</p>
        </div>
      )}

      {/* Form */}
      <div className="space-y-4">
        {/* Title Input */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Titlul i Mesazhit
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={!canEdit || saving}
            placeholder="Konfirmim i rezervimit"
            maxLength={100}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200/80 bg-white text-gray-900 placeholder-gray-500 disabled:opacity-50 disabled:bg-gray-50"
          />
          <p className="text-xs text-muted-foreground mt-1">{title.length}/100</p>
        </div>

        {/* Message Textarea */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Mesazhi
          </label>
          <textarea
            value={message}
            onChange={(e) =>
              setMessage(e.target.value.slice(0, maxCharacters))
            }
            disabled={!canEdit || saving}
            placeholder="Shkruani mesazhin që dëshironi të dërgoni..."
            maxLength={maxCharacters}
            rows={5}
            className="w-full px-4 py-3 rounded-xl border border-slate-200/80 bg-white text-gray-900 placeholder-gray-500 disabled:opacity-50 disabled:bg-gray-50 resize-none"
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              {characterCount}/{maxCharacters} karaktere
            </p>
            {characterCount >= maxCharacters - 50 && (
              <p className="text-xs text-amber-600 font-medium">
                Po afrohet limiti
              </p>
            )}
          </div>
        </div>

        {/* Toggle */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200/80">
          <div>
            <p className="text-sm font-semibold text-gray-900">
              Aktivizoni auto-mesazhin
            </p>
            <p className="text-xs text-muted-foreground">
              Përcaktoni nëse mesazhi duhet dërguar automatikisht
            </p>
          </div>
          <button
            onClick={() => setIsEnabled(!isEnabled)}
            disabled={!canEdit || saving}
            className={`relative inline-flex items-center h-6 w-11 rounded-full transition-colors ${
              isEnabled
                ? "bg-primary"
                : "bg-gray-200"
            } disabled:opacity-50`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                isEnabled ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Preview */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Pamje Paraprake
        </label>
        <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{message}</p>
          <p className="text-xs text-muted-foreground mt-3">
            Ky mesazh do të dërgohet si SMS ose email
          </p>
        </div>
      </div>

      {/* Actions */}
      {canEdit && (
        <div className="flex gap-3 pt-4 border-t border-slate-200/80">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition"
          >
            <Save className="w-4 h-4" />
            {saving ? "Po ruhet…" : "Ruaj"}
          </button>
          {autoMessage && (
            <button
              onClick={handleDelete}
              disabled={saving}
              className="flex items-center justify-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 rounded-xl font-semibold hover:bg-red-50 disabled:opacity-50 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
