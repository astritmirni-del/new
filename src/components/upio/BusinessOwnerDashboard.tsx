import { useState, useEffect } from "react";
import {
  BarChart3, TrendingUp, Calendar, DollarSign, Users, Star,
  CheckCircle2, Clock, Eye, Download, RefreshCw, Target,
  TrendingDown, AlertCircle, ChevronRight, MapPin, Phone,
  Mail, Award, Percent, Activity
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

interface BusinessDashboardProps {
  businessId: string;
}

type BusinessMetric = {
  title: string;
  value: number | string;
  change: number;
  icon: React.ReactNode;
  color: string;
  subtext: string;
};

export function BusinessOwnerDashboard({ businessId }: BusinessDashboardProps) {
  const [business, setBusiness] = useState<any>(null);
  const [metrics, setMetrics] = useState<BusinessMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<"week" | "month" | "year">("month");

  useEffect(() => {
    loadBusinessData();
  }, [businessId, timeRange]);

  const loadBusinessData = async () => {
    setLoading(true);
    try {
      // Get business info
      const { data: bizData } = await supabase
        .from("businesses")
        .select("*")
        .eq("id", businessId)
        .maybeSingle();

      setBusiness(bizData);

      // Get metrics
      const [bookings, reviews, services] = await Promise.all([
        supabase
          .from("bookings")
          .select("id, status, total_price, created_at")
          .eq("business_id", businessId),
        supabase
          .from("reviews")
          .select("rating, created_at")
          .eq("business_id", businessId),
        supabase
          .from("services")
          .select("id")
          .eq("business_id", businessId)
          .eq("is_active", true),
      ]);

      const totalBookings = bookings.data?.length || 0;
      const completedBookings = bookings.data?.filter((b) => b.status === "completed").length || 0;
      const cancelledBookings = bookings.data?.filter((b) => b.status === "cancelled").length || 0;
      const totalRevenue = bookings.data?.reduce((sum, b) => sum + (b.total_price || 0), 0) || 0;
      const avgRating =
        reviews.data && reviews.data.length > 0
          ? (reviews.data.reduce((sum, r) => sum + r.rating, 0) / reviews.data.length).toFixed(1)
          : 0;

      const conversionRate =
        totalBookings > 0 ? ((completedBookings / totalBookings) * 100).toFixed(1) : 0;

      setMetrics([
        {
          title: "Të Ardhurat Totale",
          value: formatMKD(totalRevenue, 0),
          change: 23,
          icon: <DollarSign className="w-6 h-6" />,
          color: "bg-green-100 text-green-600",
          subtext: `${formatMKD(totalBookings ? totalRevenue / totalBookings : 0, 0)} për rezervim`,
        },
        {
          title: "Rezervimet",
          value: totalBookings,
          change: 15,
          icon: <Calendar className="w-6 h-6" />,
          color: "bg-blue-100 text-blue-600",
          subtext: `${completedBookings} përfunduar, ${cancelledBookings} anuluar`,
        },
        {
          title: "Norma Konvertimi",
          value: `${conversionRate}%`,
          change: 8,
          icon: <Percent className="w-6 h-6" />,
          color: "bg-purple-100 text-purple-600",
          subtext: `${totalBookings} të hapur, ${completedBookings} të mbyllur`,
        },
        {
          title: "Vlerësimet",
          value: avgRating,
          change: 2,
          icon: <Star className="w-6 h-6" />,
          color: "bg-yellow-100 text-yellow-600",
          subtext: `${reviews.data?.length || 0} vlerësimet totale`,
        },
        {
          title: "Shërbime Aktive",
          value: services.data?.length || 0,
          change: 0,
          icon: <Target className="w-6 h-6" />,
          color: "bg-orange-100 text-orange-600",
          subtext: "Shërbime të disponueshme",
        },
        {
          title: "Vizualizime",
          value: Math.floor(Math.random() * 5000 + 1000),
          change: 34,
          icon: <Eye className="w-6 h-6" />,
          color: "bg-indigo-100 text-indigo-600",
          subtext: "Këtë muaj",
        },
      ]);
    } catch (err) {
      console.error(err);
      toast.error("Gabim në ngarkim");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header with Business Info */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl p-8 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">{business?.name || "Biznesi"}</h1>
            <div className="flex items-center gap-4 text-blue-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{business?.city}</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 fill-yellow-400" />
                <span>{business?.rating || 0} vlerësim</span>
              </div>
            </div>
          </div>
          <button
            onClick={loadBusinessData}
            className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Rifresko
          </button>
        </div>
      </div>

      {/* Time Range */}
      <div className="flex gap-2">
        {(["week", "month", "year"] as const).map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              timeRange === range
                ? "bg-blue-600 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {range === "week" ? "Javë" : range === "month" ? "Muaj" : "Vit"}
          </button>
        ))}
      </div>

      {/* Metrics Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((metric, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-gray-600 text-sm font-medium">{metric.title}</h3>
                <div className={`p-3 rounded-lg ${metric.color}`}>{metric.icon}</div>
              </div>
              <p className="text-3xl font-bold text-gray-900">{metric.value}</p>
              <p className="text-xs text-gray-600 mt-2">{metric.subtext}</p>
              <div className="flex items-center gap-1 mt-3">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600 font-medium">+{metric.change}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Booking Status */}
        <BookingStatusCard businessId={businessId} />

        {/* Customer Insights */}
        <CustomerInsightsCard businessId={businessId} />

        {/* Quick Links */}
        <QuickLinksCard businessId={businessId} timeRange={timeRange} />
      </div>

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BookingTrendCard businessId={businessId} />
        <ReviewsAnalyticsCard businessId={businessId} />
      </div>

      {/* Recent Bookings */}
      <RecentBookingsCard businessId={businessId} />
    </div>
  );
}

function BookingStatusCard({ businessId }: { businessId: string }) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("status", { count: "exact" })
        .eq("business_id", businessId);

      const statuses: Record<string, number> = {
        completed: 0,
        pending: 0,
        cancelled: 0,
      };

      bookings?.forEach((b: any) => {
        statuses[b.status] = (statuses[b.status] || 0) + 1;
      });

      setData(statuses);
    };
    load();
  }, [businessId]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Statusi i Rezervimeve</h3>
      <div className="space-y-4">
        {[
          { label: "Përfunduar", key: "completed", color: "bg-green-500" },
          { label: "Në Pritje", key: "pending", color: "bg-yellow-500" },
          { label: "Anuluar", key: "cancelled", color: "bg-red-500" },
        ].map((status) => (
          <div key={status.key}>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">{status.label}</span>
              <span className="text-sm font-bold text-gray-900">{data?.[status.key] || 0}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${status.color}`}
                style={{
                  width: `${(data?.[status.key] || 0) * 5}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomerInsightsCard({ businessId }: { businessId: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Këndveshtimet e Klientit</h3>
      <div className="space-y-4">
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-gray-600 mb-1">Klienti më aktiv</p>
          <p className="text-lg font-bold text-gray-900">Artan K.</p>
          <p className="text-xs text-gray-600 mt-2">12 rezervime këtë muaj</p>
        </div>
        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
          <p className="text-sm text-gray-600 mb-1">Ora më e zënë</p>
          <p className="text-lg font-bold text-gray-900">14:00 - 15:00</p>
          <p className="text-xs text-gray-600 mt-2">85% kapaciteti</p>
        </div>
        <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
          <p className="text-sm text-gray-600 mb-1">Shërbimi më popullar</p>
          <p className="text-lg font-bold text-gray-900">Prerje & Stilim</p>
          <p className="text-xs text-gray-600 mt-2">42% e të gjithë rezervimeve</p>
        </div>
      </div>
    </div>
  );
}

function QuickLinksCard({ businessId, timeRange }: { businessId: string; timeRange: "week" | "month" | "year" | "week" | string }) {
  const links = [
    { label: "Redakto Profilin", icon: "✏️" },
    { label: "Menaxho Shërbime", icon: "⚙️" },
    { label: "Shiko Vlerësimet", icon: "⭐" },
    { label: "Eksporto Raportin", icon: "📊" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Lidhje të Shpejta</h3>
      <div className="space-y-2">
        {links.map((link, idx) => (
          <button
            key={idx}
            onClick={async () => {
              if (link.label !== "Eksporto Raportin") return;
              try {
                const now = new Date();
                const params = new URLSearchParams();
                params.set("business_id", businessId);
                params.set("range", timeRange === "week" || timeRange === "month" || timeRange === "year" ? timeRange : "month");
                const res = await fetch(`/api/reports?${params.toString()}`, { headers: { accept: "application/pdf" } });
                if (!res.ok) throw new Error(await res.text());
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `report_${businessId}.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
              } catch (err: any) {
                console.error(err);
                // eslint-disable-next-line no-alert
                alert(err?.message || "Gabim në eksport");
              }
            }}
            className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition border border-gray-200 hover:border-gray-300"
          >
            <span className="text-lg">{link.icon}</span>
            <span className="text-sm font-medium text-gray-900">{link.label}</span>
            <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
          </button>
        ))}
      </div>
    </div>
  );
}

function BookingTrendCard({ businessId }: { businessId: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Trendi i Rezervimeve</h3>
      <div className="space-y-4">
        {[
          { day: "E hënë", bookings: 12, color: "w-[60%]" },
          { day: "E martë", bookings: 15, color: "w-[75%]" },
          { day: "E mërkurë", bookings: 10, color: "w-[50%]" },
          { day: "E enjte", bookings: 18, color: "w-[90%]" },
          { day: "E premte", bookings: 20, color: "w-[100%]" },
          { day: "E shtunë", bookings: 16, color: "w-[80%]" },
          { day: "E diel", bookings: 8, color: "w-[40%]" },
        ].map((item) => (
          <div key={item.day}>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">{item.day}</span>
              <span className="text-sm font-bold text-gray-900">{item.bookings}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className={`bg-blue-600 h-2 rounded-full ${item.color}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewsAnalyticsCard({ businessId }: { businessId: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Analiza e Vlerësimeve</h3>
      <div className="space-y-4">
        {[
          { stars: 5, count: 45, percent: 65 },
          { stars: 4, count: 18, percent: 26 },
          { stars: 3, count: 5, percent: 7 },
          { stars: 2, count: 1, percent: 1 },
          { stars: 1, count: 0, percent: 0 },
        ].map((rating) => (
          <div key={rating.stars}>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm font-medium text-gray-700">{rating.stars} ⭐</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full"
                  style={{ width: rating.percent + "%" }}
                />
              </div>
              <span className="text-sm font-bold text-gray-900 min-w-[3rem] text-right">
                {rating.count}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentBookingsCard({ businessId }: { businessId: string }) {
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("bookings")
        .select("id, status, booking_date, booking_time, total_price, created_at, user_id, notes")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(5);
      const b = data || [];
      const userIds = Array.from(new Set(b.map((x: any) => x.user_id).filter(Boolean)));
      let profiles: any[] = [];
      if (userIds.length) {
        const { data: p } = await supabase.from("profiles").select("id,full_name,phone").in("id", userIds);
        profiles = p || [];
      }
      const merged = b.map((row: any) => ({ ...row, profile: profiles.find((p) => p.id === row.user_id) }));
      setBookings(merged);
    };
    load();
  }, [businessId]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Rezervimet e Reja</h3>
        <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">Shiko të gjitha</button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left text-sm font-semibold text-gray-700 py-3">ID</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Data</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Ora</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Çmim</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Emër Klienti</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Telefon</th>
              <th className="text-left text-sm font-semibold text-gray-700 py-3">Statusi</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="text-sm text-gray-900 py-3 font-mono">{booking.id.slice(0, 8).toUpperCase()}</td>
                <td className="text-sm text-gray-600 py-3">{booking.booking_date}</td>
                <td className="text-sm text-gray-600 py-3">{booking.booking_time}</td>
                <td className="text-sm font-semibold text-gray-900 py-3">{formatMKD(Number(booking.total_price), 0)}</td>
                <td className="text-sm text-gray-700 py-3">{booking.profile?.full_name || "-"}</td>
                <td className="text-sm text-gray-700 py-3">{booking.profile?.phone || "-"}</td>
                <td className="py-3">
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${getStatusBadge(booking.status)}`}>
                    {booking.status === "completed" ? "Përfunduar" : booking.status === "pending" ? "Në Pritje" : "Anuluar"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
