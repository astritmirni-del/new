import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Save, AlertCircle, CheckCircle2, Mail, MessageSquare, Bell } from "lucide-react";

type NotificationType = "booking_confirmation" | "booking_reminder" | "welcome_to_business";

interface NotificationSetting {
  id: string;
  notification_type: NotificationType;
  enabled: boolean;
  subject: string | null;
  message: string;
  channels: string[];
  send_to_client: boolean;
  send_to_owner: boolean;
}

interface Props {
  businessId: string;
}

const NOTIFICATION_TYPES: Record<NotificationType, {
  label: string;
  description: string;
  defaultSubject: string;
  defaultMessage: string;
  variables: string[];
  icon: React.ReactNode;
}> = {
  booking_confirmation: {
    label: "Konfirmim Rezervimi",
    description: "Mesazhi që i dërgohet klientit kur bën rezevim",
    defaultSubject: "Konfirmim Rezervimi",
    defaultMessage: "Faleminderit {{client_name}}! Rezervimi yt te {{business_name}} për {{booking_date}} ora {{booking_time}} u konfirmua.",
    variables: ["{{client_name}}", "{{business_name}}", "{{booking_date}}", "{{booking_time}}", "{{staff_name}}"],
    icon: <CheckCircle2 className="w-5 h-5" />,
  },
  booking_reminder: {
    label: "Kujtim Rezervimi",
    description: "Kujtim para se klienti të arrijë",
    defaultSubject: "Kujtim Rezervimi",
    defaultMessage: "Ky është kujtim i rezervimit yt te {{business_name}} sot {{booking_time}}. Vini përpara me kohë! 🕐",
    variables: ["{{business_name}}", "{{booking_time}}"],
    icon: <Bell className="w-5 h-5" />,
  },
  welcome_to_business: {
    label: "Mirësevjen",
    description: "Mesazhi i parë kur klienti i shikon shërbimin",
    defaultSubject: "Mirësevjen!",
    defaultMessage: "Mirësevjen te {{business_name}}! 👋 Jemi të lumtur të jemi shërbimi yt.",
    variables: ["{{business_name}}"],
    icon: <MessageSquare className="w-5 h-5" />,
  },
};

export function BusinessNotificationSettings({ businessId }: Props) {
  const [settings, setSettings] = useState<NotificationSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("business_notification_settings")
        .select("*")
        .eq("business_id", businessId);

      if (error) throw error;
      setSettings((data || []) as NotificationSetting[]);
    } catch (err) {
      console.error("Gabim gjatë ngarkimit:", err);
      toast.error("Nuk u ngarkuan cilësimet");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleToggle = async (id: string, enabled: boolean) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from("business_notification_settings")
        .update({ enabled: !enabled })
        .eq("id", id);

      if (error) throw error;
      
      setSettings(s =>
        s.map(item => item.id === id ? { ...item, enabled: !enabled } : item)
      );
      toast.success(enabled ? "Disaktivuar" : "Aktivizuar");
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë përditësimit");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMessage = async (id: string, subject: string, message: string) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from("business_notification_settings")
        .update({ subject, message })
        .eq("id", id);

      if (error) throw error;
      
      setSettings(s =>
        s.map(item => item.id === id ? { ...item, subject, message } : item)
      );
      setEditingId(null);
      toast.success("Mesazhi u ruajt");
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë ruajtjes");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChannel = async (id: string, channel: string, channels: string[]) => {
    try {
      setSaving(true);
      const newChannels = channels.includes(channel)
        ? channels.filter(c => c !== channel)
        : [...channels, channel];

      const { error } = await supabase
        .from("business_notification_settings")
        .update({ channels: newChannels })
        .eq("id", id);

      if (error) throw error;
      
      setSettings(s =>
        s.map(item => item.id === id ? { ...item, channels: newChannels } : item)
      );
      toast.success("Kanalet u përditësuan");
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë përditësimit");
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
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold mb-2">Cilësimet e Notifikimeve</h3>
        <p className="text-sm text-muted-foreground">
          Vendosni mesazhet që klientët do të marrin për rezervimet dhe ngjarjet e tjera.
        </p>
      </div>

      {settings.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed p-8 text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">Nuk ka cilësime notifikimesh</p>
        </div>
      ) : (
        <div className="space-y-4">
          {settings.map((setting) => {
            const notifType = setting.notification_type as NotificationType;
            const config = NOTIFICATION_TYPES[notifType];
            const isEditing = editingId === setting.id;

            return (
              <div key={setting.id} className="rounded-lg border p-4 space-y-4 bg-white">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="text-primary mt-1">{config.icon}</div>
                    <div className="flex-1">
                      <h4 className="font-bold">{config.label}</h4>
                      <p className="text-sm text-muted-foreground">{config.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggle(setting.id, setting.enabled)}
                    disabled={saving}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      setting.enabled
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    } disabled:opacity-50`}
                  >
                    {setting.enabled ? "Aktiv" : "Pasaktiv"}
                  </button>
                </div>

                {setting.enabled && (
                  <div className="space-y-3 pt-3 border-t">
                    {/* Channels */}
                    <div>
                      <p className="text-sm font-medium mb-2">Kanalet e dërgimit:</p>
                      <div className="flex flex-wrap gap-2">
                        {["in_app", "email", "sms"].map((channel) => (
                          <button
                            key={channel}
                            onClick={() => handleToggleChannel(setting.id, channel, setting.channels)}
                            disabled={saving}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              setting.channels.includes(channel)
                                ? "bg-primary text-primary-foreground"
                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                            } disabled:opacity-50`}
                          >
                            {channel === "in_app" && "📱 Brenda aplikacionit"}
                            {channel === "email" && "📧 Email"}
                            {channel === "sms" && "💬 SMS"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Recipients */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={setting.send_to_client}
                          disabled
                          className="w-4 h-4"
                        />
                        <span className="text-sm">🧑 Dërgo klientit</span>
                      </label>
                    </div>

                    {/* Message Editor */}
                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium">Tema:</label>
                          <input
                            type="text"
                            defaultValue={setting.subject || ""}
                            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder={config.defaultSubject}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Mesazhi:</label>
                          <textarea
                            defaultValue={setting.message}
                            className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                            rows={4}
                            placeholder={config.defaultMessage}
                          />
                          <p className="text-xs text-muted-foreground mt-2">
                            Variablat e mundshëm: {config.variables.join(", ")}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              const subject = (document.querySelector(`[data-subject-${setting.id}]`) as HTMLInputElement)?.value || "";
                              const message = (document.querySelector(`[data-message-${setting.id}]`) as HTMLTextAreaElement)?.value || "";
                              handleSaveMessage(setting.id, subject, message);
                            }}
                            disabled={saving}
                            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-sm hover:opacity-90 disabled:opacity-50"
                          >
                            <Save className="w-4 h-4" />
                            Ruaj
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-4 py-2 border rounded-lg font-medium text-sm hover:bg-gray-50"
                          >
                            Anulo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-gray-50 p-3 rounded-lg space-y-1">
                        {setting.subject && (
                          <p className="text-xs font-bold text-gray-600">Tema: {setting.subject}</p>
                        )}
                        <p className="text-sm text-gray-700">{setting.message}</p>
                        <button
                          onClick={() => setEditingId(setting.id)}
                          className="text-xs font-bold text-primary hover:underline mt-2"
                        >
                          Redakto →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
