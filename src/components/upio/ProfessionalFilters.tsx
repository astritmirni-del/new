import { useState, useEffect } from "react";
import { X, ChevronLeft, SlidersHorizontal, Check } from "lucide-react";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";

export type FilterState = {
  cities: string[];
  minRating: number;
  maxRating: number;
  priceRange: [number, number];
  availableToday: boolean;
  openNow: boolean;
  topRated: boolean;
  vipOnly: boolean;
  instantApproval: boolean;
  verified: boolean;
  parking: boolean;
  wifi: boolean;
  delivery: boolean;
  homeService: boolean;
  familyFriendly: boolean;
  womenOnly: boolean;
  menOnly: boolean;
  [key: string]: any;
};

interface ProfessionalFiltersProps {
  state: FilterState;
  onChange: (state: FilterState) => void;
  onClose?: () => void;
  categories?: string[];
  selectedCategory?: string;
  onCategoryChange?: (cat: string) => void;
}

export function ProfessionalFilters({
  state,
  onChange,
  onClose,
  categories = [],
  selectedCategory = "",
  onCategoryChange,
}: ProfessionalFiltersProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    location: true,
    rating: false,
    price: false,
    availability: false,
    amenities: false,
    other: false,
  });

  const toggleSection = (section: string) => {
    setExpanded((p) => ({ ...p, [section]: !p[section] }));
  };

  const toggleCity = (city: string) => {
    const cities = state.cities.includes(city) ? state.cities.filter((c) => c !== city) : [...state.cities, city];
    onChange({ ...state, cities });
  };

  const toggleBoolean = (key: keyof FilterState) => {
    onChange({ ...state, [key]: !state[key] });
  };

  const toggleStringArray = (key: keyof FilterState, value: string) => {
    const arr = (state[key] as string[]) || [];
    const updated = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
    onChange({ ...state, [key]: updated });
  };

  const activeFiltersCount = Object.entries(state).filter(([_, v]) => {
    if (typeof v === "boolean") return v;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === "number" && Array.isArray(state.priceRange)) {
      return state.priceRange[0] > 0 || state.priceRange[1] < 10000;
    }
    return false;
  }).length;

  const clearAllFilters = () => {
    onChange({
      cities: [],
      minRating: 0,
      maxRating: 5,
      priceRange: [0, 10000],
      availableToday: false,
      openNow: false,
      topRated: false,
      vipOnly: false,
      instantApproval: false,
      verified: false,
      parking: false,
      wifi: false,
      delivery: false,
      homeService: false,
      familyFriendly: false,
      womenOnly: false,
      menOnly: false,
    });
  };

  return (
    <div className="w-full md:w-80 h-full bg-white border-l border-gray-200 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-blue-600" />
          <h2 className="font-semibold text-gray-900">Filtro Rezultatet</h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden p-1 hover:bg-gray-100 rounded text-gray-500"
            aria-label="Mbyll filtrat"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Active Filters Indicator */}
      {activeFiltersCount > 0 && (
        <div className="px-4 py-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
          <p className="text-sm text-blue-900">
            <strong>{activeFiltersCount}</strong> {activeFiltersCount === 1 ? "filtri aktiv" : "filtrat aktiv"}
          </p>
          <button onClick={clearAllFilters} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            Fshij të gjithë
          </button>
        </div>
      )}

      {/* Filters Scroll Area */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-200">
        {/* Location */}
        <FilterSection
          title="Vendndodhja"
          expanded={expanded.location}
          onToggle={() => toggleSection("location")}
        >
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {NORTH_MACEDONIA_CITIES.map((city) => (
              <label key={city} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                <input
                  type="checkbox"
                  checked={state.cities.includes(city)}
                  onChange={() => toggleCity(city)}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">{city}</span>
              </label>
            ))}
          </div>
        </FilterSection>

        {/* Rating */}
        <FilterSection title="Vlerësim" expanded={expanded.rating} onToggle={() => toggleSection("rating")}>
          <div className="space-y-3 pb-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Min: {state.minRating.toFixed(1)}</label>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={state.minRating}
                onChange={(e) => onChange({ ...state, minRating: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={state.topRated}
                onChange={() => toggleBoolean("topRated")}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Vetëm të vlerësuarit mirë (4.5+)</span>
            </label>
          </div>
        </FilterSection>

        {/* Availability */}
        <FilterSection
          title="Disponueshmëria"
          expanded={expanded.availability}
          onToggle={() => toggleSection("availability")}
        >
          <div className="space-y-2 pb-4">
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={state.openNow}
                onChange={() => toggleBoolean("openNow")}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Hapur tani</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={state.availableToday}
                onChange={() => toggleBoolean("availableToday")}
                className="rounded"
              />
              <span className="text-sm text-gray-700">I disponueshëm sot</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
              <input
                type="checkbox"
                checked={state.instantApproval}
                onChange={() => toggleBoolean("instantApproval")}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Miratim i menjëhershëm</span>
            </label>
          </div>
        </FilterSection>

        {/* Amenities */}
        <FilterSection
          title="Shërbime & Amenitete"
          expanded={expanded.amenities}
          onToggle={() => toggleSection("amenities")}
        >
          <div className="space-y-2 pb-4">
            {[
              { key: "wifi", label: "WiFi" },
              { key: "parking", label: "Parking" },
              { key: "delivery", label: "Dorëzim" },
              { key: "homeService", label: "Shërbim në Shtëpi" },
              { key: "familyFriendly", label: "I përshtatshëm për familje" },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={state[key as keyof FilterState] as boolean}
                  onChange={() => toggleBoolean(key as keyof FilterState)}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            ))}
          </div>
        </FilterSection>

        {/* Other */}
        <FilterSection title="Të tjera" expanded={expanded.other} onToggle={() => toggleSection("other")}>
          <div className="space-y-2 pb-4">
            {[
              { key: "verified", label: "Verifuak" },
              { key: "vipOnly", label: "Vetëm VIP" },
              { key: "womenOnly", label: "Vetëm për femra" },
              { key: "menOnly", label: "Vetëm për meshkuj" },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={state[key as keyof FilterState] as boolean}
                  onChange={() => toggleBoolean(key as keyof FilterState)}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 flex-shrink-0 space-y-2">
        <button
          onClick={clearAllFilters}
          className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
        >
          Fshij Filtrat
        </button>
        {onClose && (
          <button
            onClick={onClose}
            className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
          >
            Krijo
          </button>
        )}
      </div>
    </div>
  );
}

function FilterSection({
  title,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white">
      <button
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition"
      >
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <ChevronLeft className={`w-4 h-4 text-gray-500 transition-transform ${expanded ? "rotate-90" : ""}`} />
      </button>
      {expanded && <div className="px-4 pb-2">{children}</div>}
    </div>
  );
}

// Modal version for mobile
export function ProfessionalFiltersModal({
  isOpen,
  onClose,
  state,
  onChange,
  categories,
  selectedCategory,
  onCategoryChange,
}: ProfessionalFiltersProps & { isOpen: boolean }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-end">
      <div className="w-full h-full bg-white animate-slideInRight overflow-y-auto md:hidden">
        <ProfessionalFilters
          state={state}
          onChange={onChange}
          onClose={onClose}
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={onCategoryChange}
        />
      </div>
    </div>
  );
}
