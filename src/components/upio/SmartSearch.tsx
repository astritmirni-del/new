import { useState, useEffect, useRef } from "react";
import {
  Search, Building2, Package, Users, Sparkles, ChevronRight, Clock,
  Star, MapPin, X, Loader, TrendingUp
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type SearchResult = {
  kind: string;
  id: string;
  title: string;
  subtitle: string;
  image_url: string | null;
  business_id: string;
  similarity: number;
};

interface SmartSearchProps {
  placeholder?: string;
  maxResults?: number;
  onSelect?: (result: SearchResult) => void;
  autoFocus?: boolean;
}

const AUTOCORRECT_SUGGESTIONS: Record<string, string> = {
  "barber": "berber",
  "salon": "salon",
  "restaurant": "restorant",
  "hotel": "hotel",
  "spa": "spa",
  "gym": "xhim",
  "dentist": "dentist",
  "doctor": "doktor",
  "cafe": "kafe",
  "pizz": "pica",
};

function suggestCorrection(query: string): string | null {
  const lower = query.toLowerCase();
  for (const [typo, correction] of Object.entries(AUTOCORRECT_SUGGESTIONS)) {
    if (lower.includes(typo) && !lower.includes(correction)) {
      return query.toLowerCase().replace(typo, correction);
    }
  }
  return null;
}

export function SmartSearch({
  placeholder = "Kërko biznese, shërbime, produkte...",
  maxResults = 10,
  onSelect,
  autoFocus = false,
}: SmartSearchProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Auto-search as user types
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length > 0) {
        performSearch(query);
      } else {
        setResults([]);
        setOpen(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const performSearch = async (q: string) => {
    setLoading(true);
    setSuggestion(suggestCorrection(q));

    try {
      // First try the fuzzy search
      const { data, error } = await supabase.rpc("global_search", {
        q: q.toLowerCase(),
        max_results: maxResults,
      });

      if (error) {
        console.error(error);
        setResults([]);
        return;
      }

      setResults((data || []) as SearchResult[]);
      setOpen(true);
      setSelectedIdx(-1);
    } catch (err) {
      console.error(err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIdx((i) => (i < results.length - 1 ? i + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIdx((i) => (i > 0 ? i - 1 : results.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIdx >= 0 && results[selectedIdx]) {
          handleSelectResult(results[selectedIdx]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  };

  const handleSelectResult = (result: SearchResult) => {
    if (onSelect) {
      onSelect(result);
    } else {
      navigate({
        to: result.kind === "business" ? `/business/${result.business_id}` : `/business/${result.business_id}`,
      });
    }
    setOpen(false);
    setQuery("");
  };

  const getIcon = (kind: string) => {
    switch (kind) {
      case "business":
        return <Building2 className="w-4 h-4" />;
      case "service":
        return <Sparkles className="w-4 h-4" />;
      case "product":
        return <Package className="w-4 h-4" />;
      default:
        return <Search className="w-4 h-4" />;
    }
  };

  const getKindLabel = (kind: string) => {
    const labels = { business: "Biznesi", service: "Shërbim", product: "Produkt" };
    return labels[kind as keyof typeof labels] || kind;
  };

  return (
    <div className="relative w-full">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-4 top-3 w-5 h-5 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.length > 0 && setOpen(true)}
          autoFocus={autoFocus}
          placeholder={placeholder}
          className="w-full pl-12 pr-10 py-3 border border-gray-300 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("");
              setResults([]);
              setOpen(false);
            }}
            className="absolute right-3 top-3 p-1 hover:bg-gray-100 rounded-lg text-gray-400"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        {loading && (
          <div className="absolute right-3 top-3">
            <Loader className="w-5 h-5 text-blue-600 animate-spin" />
          </div>
        )}
      </div>

      {/* Suggestion */}
      {suggestion && (
        <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-amber-900">
              Ndërkohë, zoti deklaron: <strong>{suggestion}</strong>?
            </p>
            <button
              onClick={() => {
                setQuery(suggestion);
                setSuggestion(null);
              }}
              className="text-sm text-amber-700 hover:text-amber-800 font-medium mt-1"
            >
              Po, kjo
            </button>
          </div>
        </div>
      )}

      {/* Results Dropdown */}
      {open && query.length > 0 && (
        <div
          ref={resultsRef}
          className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-300 rounded-xl shadow-lg z-50 overflow-hidden"
        >
          {loading ? (
            <div className="p-8 text-center">
              <Loader className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
              <p className="text-sm text-gray-600">Duke kërkuar...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Search className="w-6 h-6 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Nuk ka rezultate për "{query}"</p>
            </div>
          ) : (
            <div className="divide-y max-h-96 overflow-y-auto">
              {results.map((result, idx) => (
                <button
                  key={result.id}
                  onClick={() => handleSelectResult(result)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  className={`w-full px-4 py-3 text-left hover:bg-blue-50 transition ${
                    selectedIdx === idx ? "bg-blue-100" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-gray-100 rounded-lg flex-shrink-0 text-gray-600">
                      {getIcon(result.kind)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900 truncate">{result.title}</p>
                        <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-700 rounded whitespace-nowrap">
                          {getKindLabel(result.kind)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 truncate mt-0.5">{result.subtitle}</p>
                      {result.similarity && (
                        <p className="text-xs text-gray-500 mt-1">
                          Rëndësi: {Math.round(result.similarity * 100)}%
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Footer with trending */}
          {results.length > 0 && (
            <div className="p-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
              <p className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Përpiquni të kërkoni më shumë për më shumë rezultate
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Standalone search page component
export function SmartSearchPage() {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Kërko në UPIO</h1>
        <p className="text-gray-600">Gjej biznese, shërbime dhe produkte</p>
      </div>

      <SmartSearch autoFocus maxResults={20} />

      <div className="mt-12">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Kategoritë Popullore</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {["Berber", "Restorant", "Spa", "Dentist", "Hotel", "Xhim", "Salon", "Kafe"].map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setRecentSearches([cat, ...recentSearches.filter((s) => s !== cat)].slice(0, 5));
              }}
              className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg hover:border-blue-400 transition text-sm font-medium text-gray-900"
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
