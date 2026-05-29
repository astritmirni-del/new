import { useState, useEffect } from "react";
import {
  Activity, Calendar, Clock, User, Building2, Package, MessageSquare,
  FileText, AlertCircle, ChevronDown, Search, Filter, Download, X,
  CheckCircle2, XCircle, Clock3, Eye, Zap, Shield, Star
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type AuditLog = {
  id: string;
  actor_id: string;
  actor_type: string;
  entity_type: string;
  entity_id: string;
  related_business_id: string | null;
  action: string;
  changes_description: string | null;
  reason: string | null;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  created_at: string;
};

type ActivityFilter = {
  entityType: string;
  action: string;
  dateRange: "today" | "week" | "month" | "all";
  searchQuery: string;
};

const ENTITY_ICONS: Record<string, React.ReactNode> = {
  business: <Building2 className="w-4 h-4" />,
  booking: <Calendar className="w-4 h-4" />,
  user: <User className="w-4 h-4" />,
  message: <MessageSquare className="w-4 h-4" />,
  service: <Package className="w-4 h-4" />,
  product: <Package className="w-4 h-4" />,
  review: <Star className="w-4 h-4" />,
};

const ACTION_LABELS: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  created: { label: "Krijuar", color: "text-green-600", icon: <CheckCircle2 className="w-4 h-4" /> },
  updated: { label: "Përditësuar", color: "text-blue-600", icon: <Eye className="w-4 h-4" /> },
  deleted: { label: "Fshirë", color: "text-red-600", icon: <XCircle className="w-4 h-4" /> },
  cancelled: { label: "Anuluar", color: "text-orange-600", icon: <AlertCircle className="w-4 h-4" /> },
  message_sent: { label: "Mesazh Dërguar", color: "text-purple-600", icon: <MessageSquare className="w-4 h-4" /> },
  suspended: { label: "Pezulluar", color: "text-red-600", icon: <AlertCircle className="w-4 h-4" /> },
  approved: { label: "Miratuar", color: "text-green-600", icon: <CheckCircle2 className="w-4 h-4" /> },
  draft: { label: "Draft", color: "text-gray-600", icon: <FileText className="w-4 h-4" /> },
};

export function AdminActivityViewer({ businessId }: { businessId?: string }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState<ActivityFilter>({
    entityType: "",
    action: "",
    dateRange: "week",
    searchQuery: "",
  });

  useEffect(() => {
    loadAuditLogs();
  }, [filters, businessId]);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      let query: any = (supabase as any)
        .from("activity_audit_log")
        .select("*")
        .order("created_at", { ascending: false });

      if (businessId) {
        query = query.eq("related_business_id", businessId);
      }

      if (filters.entityType) {
        query = query.eq("entity_type", filters.entityType);
      }

      if (filters.action) {
        query = query.eq("action", filters.action);
      }

      if (filters.dateRange !== "all") {
        const now = new Date();
        const daysAgo = filters.dateRange === "today" ? 1 : filters.dateRange === "week" ? 7 : 30;
        const startDate = new Date(now.setDate(now.getDate() - daysAgo)).toISOString();
        query = query.gte("created_at", startDate);
      }

      const { data, error } = await query.limit(100);

      if (error) {
        toast.error("Gabim në ngarkim të logut");
        console.error(error);
        return;
      }

      setLogs((data || []) as AuditLog[]);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const csv = [
      ["Data", "Veprimi", "Entiteti", "Përshkrimi", "Arsyeja", "Aktor"],
      ...logs.map((log) => [
        new Date(log.created_at).toLocaleString(),
        ACTION_LABELS[log.action]?.label || log.action,
        log.entity_type,
        log.changes_description || "-",
        log.reason || "-",
        log.actor_type,
      ]),
    ]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Akticiteti i Sistemit</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-3 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filtro
            </button>
            <button
              onClick={exportToCSV}
              className="px-3 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Eksporto
            </button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium">Entiteti</label>
                <select
                  value={filters.entityType}
                  onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Të gjitha</option>
                  <option value="business">Biznesi</option>
                  <option value="booking">Rezervimi</option>
                  <option value="user">Përdoruesi</option>
                  <option value="message">Mesazh</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Veprimi</label>
                <select
                  value={filters.action}
                  onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Të gjitha</option>
                  <option value="created">Krijuar</option>
                  <option value="updated">Përditësuar</option>
                  <option value="cancelled">Anuluar</option>
                  <option value="message_sent">Mesazh Dërguar</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Periudha</label>
                <select
                  value={filters.dateRange}
                  onChange={(e) => setFilters({ ...filters, dateRange: e.target.value as any })}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="today">Sot</option>
                  <option value="week">Javë</option>
                  <option value="month">Muaj</option>
                  <option value="all">Të gjithë</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Kërko</label>
                <input
                  type="text"
                  placeholder="Kërko..."
                  value={filters.searchQuery}
                  onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Activity List */}
      <div className="divide-y divide-gray-200">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Ngarkim...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-gray-500">Nuk ka aktivitete</div>
        ) : (
          logs.map((log) => {
            const actionInfo = ACTION_LABELS[log.action] || { label: log.action, color: "text-gray-600", icon: null };
            const entityIcon = ENTITY_ICONS[log.entity_type];
            const isExpanded = expandedId === log.id;

            return (
              <div key={log.id} className="p-4 hover:bg-gray-50 transition">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : log.id)}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-shrink-0 p-2 bg-gray-100 rounded-lg">{entityIcon}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{log.entity_type}</span>
                        <span className={`text-sm font-medium ${actionInfo.color}`}>
                          {actionInfo.icon}
                        </span>
                        <span className={`text-sm font-medium ${actionInfo.color}`}>{actionInfo.label}</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{log.changes_description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <time className="text-sm text-gray-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </time>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition ${isExpanded ? "rotate-180" : ""}`} />
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 text-sm">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="font-medium text-gray-700">Aktor</p>
                        <p className="text-gray-600">{log.actor_type}</p>
                      </div>
                      {log.reason && (
                        <div>
                          <p className="font-medium text-gray-700">Arsyeja</p>
                          <p className="text-gray-600">{log.reason}</p>
                        </div>
                      )}
                      {log.old_values && (
                        <div>
                          <p className="font-medium text-gray-700">E vjetër</p>
                          <pre className="text-xs bg-white p-2 rounded border border-gray-200 overflow-auto">
                            {JSON.stringify(log.old_values, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.new_values && (
                        <div>
                          <p className="font-medium text-gray-700">E re</p>
                          <pre className="text-xs bg-white p-2 rounded border border-gray-200 overflow-auto">
                            {JSON.stringify(log.new_values, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
