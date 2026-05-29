import { useState, useEffect } from "react";
import {
  Plus, Edit, Trash2, Search, Filter, Package, Zap, Image as ImageIcon,
  Save, X, ChevronDown, MoreVertical, DollarSign, Clock, Archive,
  AlertCircle, CheckCircle2, Eye, EyeOff
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

type Service = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

type Product = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  stock: number | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

type TabType = "services" | "products";
type FormType = Service | Product | null;

interface ServiceProductManagerProps {
  businessId: string;
  isOwner: boolean;
}

export function ServiceProductManager({ businessId, isOwner }: ServiceProductManagerProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<TabType>("services");
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Service & Product>>({
    name: "",
    description: "",
    price: 0,
    duration_minutes: 30,
    stock: null,
    category: "",
    is_active: true,
  });

  useEffect(() => {
    loadData();
  }, [businessId, tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === "services") {
        const { data, error } = await supabase
          .from("services")
          .select("*")
          .eq("business_id", businessId)
          .order("sort_order, created_at");
        if (error) throw error;
        setServices((data as Service[]) || []);
      } else {
        const { data, error } = await supabase
          .from("business_products")
          .select("*")
          .eq("business_id", businessId)
          .order("sort_order, created_at");
        if (error) throw error;
        setProducts((data as Product[]) || []);
      }
    } catch (err) {
      console.error(err);
      toast.error("Gabim në ngarkim");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Emri është i detyrueshëm");
      return;
    }

    try {
      if (tab === "services") {
        if (editingId) {
          const { error } = await supabase
            .from("services")
            .update(formData)
            .eq("id", editingId);
          if (error) throw error;
          toast.success("Shërbimi u përditësua");
        } else {
          const { error } = await supabase.from("services").insert({
            ...formData,
            business_id: businessId,
          });
          if (error) throw error;
          toast.success("Shërbimi u shtua");
        }
      } else {
        if (editingId) {
          const { error } = await supabase
            .from("business_products")
            .update(formData)
            .eq("id", editingId);
          if (error) throw error;
          toast.success("Produkti u përditësua");
        } else {
          const { error } = await supabase.from("business_products").insert({
            ...formData,
            business_id: businessId,
          });
          if (error) throw error;
          toast.success("Produkti u shtua");
        }
      }

      resetForm();
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Gabim në ruajtje");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Je i sigurt?")) return;
    try {
      const table = tab === "services" ? "services" : "business_products";
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
      toast.success("Fshirë me sukses");
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Gabim në fshirje");
    }
  };

  const handleEdit = (item: Service | Product) => {
    setFormData(item);
    setEditingId(item.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: 0,
      duration_minutes: 30,
      stock: null,
      category: "",
      is_active: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const table = tab === "services" ? "services" : "business_products";
      const { error } = await supabase
        .from(table)
        .update({ is_active: !currentStatus })
        .eq("id", id);
      if (error) throw error;
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Gabim");
    }
  };

  const data = tab === "services" ? services : products;
  const filtered = data.filter(
    (item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Shërbime & Produkte</h2>
          </div>
          {isOwner && (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              {tab === "services" ? "Shto Shërbim" : "Shto Produkt"}
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-200">
          <button
            onClick={() => setTab("services")}
            className={`px-4 py-2 font-medium border-b-2 transition ${
              tab === "services"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Zap className="w-4 h-4 inline mr-2" />
            Shërbime
          </button>
          <button
            onClick={() => setTab("products")}
            className={`px-4 py-2 font-medium border-b-2 transition ${
              tab === "products"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Package className="w-4 h-4 inline mr-2" />
            Produkte
          </button>
        </div>

        {/* Search */}
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Kërko ${tab === "services" ? "shërbime" : "produkte"}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="font-semibold">
                {editingId ? "Ndrysho" : "Shto"} {tab === "services" ? "Shërbim" : "Produkt"}
              </h3>
              <button onClick={resetForm} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Emri *</label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Emri i shërbimit/produktit"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Përshkrimi</label>
                <textarea
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={3}
                  placeholder="Përshkrim"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Çmim (MKD) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.price || 0}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="0.00"
                />
              </div>

              {tab === "services" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kohëzgjatja (minuta)</label>
                  <input
                    type="number"
                    value={formData.duration_minutes || 30}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              )}

              {tab === "products" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kategoria</label>
                    <input
                      type="text"
                      value={(formData as Partial<Product>).category || ""}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="p.sh. Elektronikë"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sasia në Stok</label>
                    <input
                      type="number"
                      value={(formData as Partial<Product>).stock || 0}
                      onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active !== false}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Aktiv</span>
              </label>
            </div>

            <div className="p-4 border-t border-gray-200 flex gap-2">
              <button
                onClick={handleSave}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                Ruaj
              </button>
              <button
                onClick={resetForm}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Anulo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="divide-y">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Ngarkim...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {data.length === 0
              ? isOwner
                ? "Nuk ke shtuar asnjë element. Shto disa për të filluar!"
                : "Nuk ka elemente"
              : "Nuk ka rezultate"}
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="p-4 hover:bg-gray-50 transition flex items-center justify-between">
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">{item.name}</h4>
                {item.description && (
                  <p className="text-sm text-gray-600 line-clamp-1 mt-1">{item.description}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4" />
                    {formatMKD(item.price, 0)}
                  </span>
                  {(item as Service).duration_minutes && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {(item as Service).duration_minutes} min
                    </span>
                  )}
                  {(item as Product).stock !== undefined && (
                    <span>Stok: {(item as Product).stock}</span>
                  )}
                </div>
              </div>

              {isOwner && (
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => toggleActive(item.id, item.is_active)}
                    className={`p-2 rounded transition ${
                      item.is_active
                        ? "bg-green-100 text-green-600 hover:bg-green-200"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    title={item.is_active ? "Aktiv" : "Joaktiv"}
                  >
                    {item.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleEdit(item)}
                    className="p-2 hover:bg-blue-100 text-blue-600 rounded transition"
                    title="Ndrysho"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 hover:bg-red-100 text-red-600 rounded transition"
                    title="Fshij"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
