import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Clock, AlertCircle } from "lucide-react";

interface BlockedTime {
  id: string;
  start_time: string;
  end_time: string;
  reason: string;
  notes: string | null;
  is_break: boolean;
}

interface Props {
  businessId: string;
}

export function BlockedTimesManager({ businessId }: Props) {
  const [blockedTimes, setBlockedTimes] = useState<BlockedTime[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formStartTime, setFormStartTime] = useState("09:00");
  const [formEndTime, setFormEndTime] = useState("10:00");
  const [formReason, setFormReason] = useState("Rezervim manual");
  const [formNotes, setFormNotes] = useState("");
  const [formIsBreak, setFormIsBreak] = useState(false);

  const loadBlockedTimes = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("blocked_times")
        .select("*")
        .eq("business_id", businessId)
        .order("start_time", { ascending: false })
        .limit(100);

      if (error) throw error;
      setBlockedTimes((data || []) as BlockedTime[]);
    } catch (err) {
      console.error(err);
      toast.error("Nuk u ngarkuan periudhat e bllookuara");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadBlockedTimes();
  }, [loadBlockedTimes]);

  const handleAdd = async () => {
    try {
      if (!formDate || !formStartTime || !formEndTime) {
        toast.error("Plotëso të gjitha fushat");
        return;
      }

      const startTime = new Date(`${formDate}T${formStartTime}:00Z`);
      const endTime = new Date(`${formDate}T${formEndTime}:00Z`);

      if (endTime <= startTime) {
        toast.error("Ora e mbarimit duhet të jetë më pas se ora e fillimit");
        return;
      }

      setSaving(true);
      const { error } = await supabase.from("blocked_times").insert({
        business_id: businessId,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        reason: formReason,
        notes: formNotes || null,
        is_break: formIsBreak,
      });

      if (error) throw error;

      toast.success("Periudha u bllokua");
      setFormDate(new Date().toISOString().split("T")[0]);
      setFormStartTime("09:00");
      setFormEndTime("10:00");
      setFormReason("Rezervim manual");
      setFormNotes("");
      setFormIsBreak(false);
      setShowForm(false);
      void loadBlockedTimes();
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë ruajtjes");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hiq këtë periudhë?")) return;
    try {
      setSaving(true);
      const { error } = await supabase
        .from("blocked_times")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Periudha u hoq");
      void loadBlockedTimes();
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë fshirjes");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold mb-1">Bllokim Manual i Periudhave</h3>
          <p className="text-sm text-muted-foreground">
            Bllokoji termin për telefonat, vizita, pushim ose arsye të tjera
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-bold text-sm hover:opacity-90"
        >
          <Plus className="w-4 h-4" /> Bllokoji Periudhën
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="border rounded-lg p-4 bg-primary/5">
          <div className="space-y-3">
            {/* Date & Time */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold block mb-1">Data</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">
                  Fillim
                </label>
                <input
                  type="time"
                  value={formStartTime}
                  onChange={(e) => setFormStartTime(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">
                  Mbarim
                </label>
                <input
                  type="time"
                  value={formEndTime}
                  onChange={(e) => setFormEndTime(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="text-xs font-bold block mb-1">Arsyeja</label>
              <select
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Rezervim manual">📞 Rezervim manual (telefon)</option>
                <option value="Walk-in">🚶 Walk-in (vizita direktë)</option>
                <option value="Pushim">☕ Pushim</option>
                <option value="Mirëmbajtje">🔧 Mirëmbajtje</option>
                <option value="Trajnim">📚 Trajnim stafi</option>
                <option value="Pushim annual">🏖️ Pushim annual</option>
                <option value="Takim biznes">💼 Takim biznes</option>
                <option value="Tjetër">❓ Tjetër</option>
              </select>
            </div>

            {/* Is Break */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formIsBreak}
                onChange={(e) => setFormIsBreak(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm font-medium">Pushim (p.sh. drekë)</span>
            </label>

            {/* Notes */}
            <div>
              <label className="text-xs font-bold block mb-1">
                Shënime (opsionale)
              </label>
              <textarea
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="p.sh. Klienti i marrë telefonin, më duhet të përgatitem, etj."
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                rows={2}
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleAdd}
                disabled={saving}
                className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-bold text-sm hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Po bllokoh..." : "Bllokoji"}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="flex-1 px-4 py-2 border rounded-lg font-bold text-sm hover:bg-secondary"
              >
                Anulo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      {blockedTimes.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed p-8 text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">Nuk ka periudha të bllokunuara</p>
        </div>
      ) : (
        <div className="space-y-2">
          {blockedTimes.map((block) => {
            const start = new Date(block.start_time);
            const end = new Date(block.end_time);
            const date = start.toLocaleDateString("sq-AL", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const timeRange = `${start.getHours().toString().padStart(2, "0")}:${start
              .getMinutes()
              .toString()
              .padStart(2, "0")} - ${end.getHours().toString().padStart(2, "0")}:${end
              .getMinutes()
              .toString()
              .padStart(2, "0")}`;

            return (
              <div
                key={block.id}
                className={`border rounded-lg p-3 flex items-start justify-between gap-3 ${
                  block.is_break
                    ? "bg-blue-50 border-blue-200"
                    : "bg-orange-50 border-orange-200"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4" />
                    <p className="font-bold text-sm">{date}</p>
                    <p className="text-xs font-bold text-muted-foreground">
                      {timeRange}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{block.reason}</p>
                  {block.notes && (
                    <p className="text-xs text-muted-foreground mt-1">
                      "{block.notes}"
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(block.id)}
                  disabled={saving}
                  className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition disabled:opacity-50"
                  title="Fshi"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
