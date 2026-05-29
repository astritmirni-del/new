import { useState, useEffect } from "react";
import {
  BarChart3, TrendingUp, Users, Building2, Calendar, DollarSign,
  AlertTriangle, CheckCircle2, Clock, Activity, Settings, Download,
  RefreshCw, Eye, Filter, ChevronRight, ArrowUp, ArrowDown,
  Map, Star, Award, Zap, Percent, Target, Signal, Lock, Shield,
  Search, MoreVertical
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

type MetricCard = {
  title: string;
  value: number | string;
  change: number;
  icon: React.ReactNode;
  color: string;
  trend: "up" | "down" | "neutral";
};

type SystemHealth = {
  status: "healthy" | "warning" | "critical";
  uptime: number;
  responseTime: number;
  errorRate: number;
  activeUsers: number;
};

export function ProfessionalAdminDashboard() {
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month" | "year">("month");
  const [metrics, setMetrics] = useState<MetricCard[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState("all");

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [timeRange]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Get counts
      const [businesses, users, bookings, reviews] = await Promise.all([
        supabase
          .from("businesses")
          .select("id", { count: "exact", head: true })
          .in("status", ["approved", "active"]),
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("bookings")
          .select("id, total_price", { count: "exact" }),
        supabase
          .from("reviews")
          .select("id", { count: "exact", head: true }),
      ]);

      const totalRevenue = bookings.data?.reduce((sum, b) => sum + (b.total_price || 0), 0) || 0;

      setMetrics([
        {
          title: "Bizneset Aktiv",
          value: businesses.count || 0,
          change: 12,
          icon: <Building2 className="w-6 h-6" />,
          color: "bg-blue-100 text-blue-600",
          trend: "up",
        },
        {
          title: "Përdoruesit",
          value: users.count || 0,
          change: 8,
          icon: <Users className="w-6 h-6" />,
          color: "bg-green-100 text-green-600",
          trend: "up",
        },
        {
          title: "Rezervimet",
          value: bookings.count || 0,
          change: 15,
          icon: <Calendar className="w-6 h-6" />,
          color: "bg-purple-100 text-purple-600",
          trend: "up",
        },
        {
          title: "Të Ardhurat (MKD)",
          value: formatMKD(totalRevenue, 0),
          change: 22,
          icon: <DollarSign className="w-6 h-6" />,
          color: "bg-amber-100 text-amber-600",
          trend: "up",
        },
        {
          title: "Vlerësimet",
          value: reviews.count || 0,
          change: 5,
          icon: <Star className="w-6 h-6" />,
          color: "bg-pink-100 text-pink-600",
          trend: "up",
        },
        {
          title: "Ndërtim në Çift",
          value: "98.5%",
          change: 2,
          icon: <TrendingUp className="w-6 h-6" />,
          color: "bg-teal-100 text-teal-600",
          trend: "neutral",
        },
      ]);

      setSystemHealth({
        status: "healthy",
        uptime: 99.98,
        responseTime: 145,
        errorRate: 0.02,
        activeUsers: 342,
      });
    } catch (err) {
      console.error(err);
      toast.error("Gabim në ngarkim të të dhënave");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Paneli i Kontrollit</h1>
          <p className="text-gray-600 mt-1">Përfundim i përgjithshëm i sistemit</p>
        </div>
        <button
          onClick={loadDashboardData}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Rifresko
        </button>
      </div>

      {/* Time Range Selector */}
      <div className="flex gap-2">
        {(["today", "week", "month", "year"] as const).map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              timeRange === range
                ? "bg-blue-600 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {range === "today"
              ? "Sot"
              : range === "week"
              ? "Javë"
              : range === "month"
              ? "Muaj"
              : "Vit"}
          </button>
        ))}
      </div>

      {/* Metrics Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((metric, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">{metric.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{metric.value}</p>
                  <div className="flex items-center gap-1 mt-3">
                    {metric.trend === "up" && (
                      <>
                        <ArrowUp className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-600 font-medium">+{metric.change}%</span>
                      </>
                    )}
                    {metric.trend === "down" && (
                      <>
                        <ArrowDown className="w-4 h-4 text-red-600" />
                        <span className="text-sm text-red-600 font-medium">{metric.change}%</span>
                      </>
                    )}
                    {metric.trend === "neutral" && (
                      <span className="text-sm text-gray-600">Stabil</span>
                    )}
                  </div>
                </div>
                <div className={`p-3 rounded-lg ${metric.color}`}>{metric.icon}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* System Health & Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <SystemHealthCard health={systemHealth} />

        {/* Quick Actions */}
        <QuickActionsCard />

        {/* Top Businesses */}
        <TopBusinessesCard />
      </div>

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BookingAnalytics />
        <RevenueAnalytics />
      </div>

      {/* Recent Activities */}
      <RecentActivitiesWidget />
    </div>
  );
}

function SystemHealthCard({ health }: { health: SystemHealth | null }) {
  if (!health) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-100 text-green-700 border-green-300";
      case "warning":
        return "bg-yellow-100 text-yellow-700 border-yellow-300";
      case "critical":
        return "bg-red-100 text-red-700 border-red-300";
      default:
        return "";
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <Signal className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Shëndeti i Sistemit</h3>
      </div>

      <div className="space-y-4">
        <div className={`p-3 rounded-lg border ${getStatusColor(health.status)}`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-medium">
              {health.status === "healthy" ? "Punon Mirë" : "Probleme"}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600">Uptime</span>
              <span className="text-sm font-semibold text-gray-900">{health.uptime}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${health.uptime}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600">Përgjigje (ms)</span>
              <span className="text-sm font-semibold text-gray-900">{health.responseTime}ms</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: Math.min(health.responseTime / 5, 100) + "%" }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600">Gabime</span>
              <span className="text-sm font-semibold text-gray-900">{health.errorRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-red-600 h-2 rounded-full"
                style={{ width: health.errorRate * 10 + "%" }}
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-gray-200">
          <p className="text-sm text-gray-600">
            <strong>{health.activeUsers}</strong> përdorues aktiv
          </p>
        </div>
      </div>
    </div>
  );
}

function QuickActionsCard() {
  const actions = [
    { icon: Building2, label: "Aprovo Biznese", color: "text-blue-600" },
    { icon: AlertTriangle, label: "Përfundim Pezull", color: "text-red-600" },
    { icon: Users, label: "Menaxho Përdoruesit", color: "text-green-600" },
    { icon: Download, label: "Eksporto Raportin", color: "text-purple-600" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <Zap className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Vepra të Shpejta</h3>
      </div>

      <div className="space-y-2">
        {actions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <button
              key={idx}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition border border-gray-200 hover:border-gray-300"
            >
              <Icon className={`w-5 h-5 ${action.color}`} />
              <span className="text-sm font-medium text-gray-900">{action.label}</span>
              <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TopBusinessesCard() {
  const businesses = [
    { name: "Saloni i Bukurisë Premium", rating: 4.9, bookings: 342 },
    { name: "Restorani Në Qendër", rating: 4.8, bookings: 298 },
    { name: "Shëndeti & Fitness Plus", rating: 4.7, bookings: 276 },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <Award className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Bizneset Top</h3>
      </div>

      <div className="space-y-3">
        {businesses.map((biz, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition"
          >
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold text-blue-600">{idx + 1}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{biz.name}</p>
              <p className="text-xs text-gray-600">{biz.bookings} rezervime</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              <span className="text-sm font-semibold text-gray-900">{biz.rating}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BookingAnalytics() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Analiza e Rezervimeve</h3>
        </div>
        <button className="p-2 hover:bg-gray-100 rounded-lg transition">
          <MoreVertical className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="space-y-4">
        {[
          { label: "E Zbatuar", count: 1234, percent: 65, color: "bg-green-500" },
          { label: "Në Pritje", count: 456, percent: 24, color: "bg-yellow-500" },
          { label: "Anuluar", count: 123, percent: 8, color: "bg-red-500" },
          { label: "Në Draft", count: 67, percent: 3, color: "bg-gray-500" },
        ].map((item, idx) => (
          <div key={idx}>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
              <span className="text-sm font-semibold text-gray-900">{item.count}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${item.color}`}
                style={{ width: item.percent + "%" }}
              />
            </div>
            <p className="text-xs text-gray-600 mt-1">{item.percent}% e totalit</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RevenueAnalytics() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <DollarSign className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Të Ardhura</h3>
        </div>
        <button className="p-2 hover:bg-gray-100 rounded-lg transition">
          <Download className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Këtë Muaj</p>
            <p className="text-2xl font-bold text-gray-900">{formatMKD(45234, 0)}</p>
            <p className="text-xs text-green-600 mt-2">+15% nga muaji i kaluar</p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Komisiont (UPIO)</p>
            <p className="text-2xl font-bold text-gray-900">{formatMKD(4523, 0)}</p>
            <p className="text-xs text-gray-600 mt-2">10% nga të ardhura</p>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200">
          <p className="text-sm font-medium text-gray-700 mb-3">Më i mirë në kategori:</p>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">Sallone Bukurie</p>
              <p className="text-xs text-gray-600">{formatMKD(12450, 0)} këtë muaj</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecentActivitiesWidget() {
  const activities = [
    { type: "booking", text: "Rezervim i ri: Salon Bukurie", time: "5 min më përpara", icon: Calendar },
    { type: "business", text: "Biznesi i ri: Restorani Premium", time: "15 min më përpara", icon: Building2 },
    { type: "user", text: "Përdorues i ri i regjistruar", time: "32 min më përpara", icon: Users },
    { type: "review", text: "Vlerësim i ri: 5★", time: "1 orë më përpara", icon: Star },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Aktivitete të Reja</h3>
        </div>
        <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
          Shiko të gjitha
        </button>
      </div>

      <div className="space-y-3">
        {activities.map((activity, idx) => {
          const Icon = activity.icon;
          return (
            <div key={idx} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition">
              <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                <Icon className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{activity.text}</p>
                <p className="text-xs text-gray-600">{activity.time}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
