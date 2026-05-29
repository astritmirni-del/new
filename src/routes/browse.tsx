import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, Star, Flame } from "lucide-react";
import { useMemo } from "react";
import { MobileShell } from "@/components/upio/MobileShell";
import { BusinessCard } from "@/components/upio/BusinessCard";
import { useApprovedBusinesses } from "@/hooks/useBusinesses";

export type BrowseList = "newest" | "rated" | "popular";

const LIST_META: Record<
  BrowseList,
  { title: string; subtitle: string; icon: typeof Clock }
> = {
  newest: {
    title: "Më të rejat",
    subtitle: "Nga më i ri te më i vjetër",
    icon: Clock,
  },
  rated: {
    title: "Më të vlerësuarat",
    subtitle: "Nga vlerësimi më i lartë te më i ulët",
    icon: Star,
  },
  popular: {
    title: "Popular right now",
    subtitle: "Nga më popullorët te më pak",
    icon: Flame,
  },
};

export const Route = createFileRoute("/browse")({
  validateSearch: (s: Record<string, unknown>): { list: BrowseList } => {
    const raw = String(s.list ?? "newest");
    const list: BrowseList =
      raw === "rated" || raw === "popular" || raw === "newest" ? raw : "newest";
    return { list };
  },
  head: (ctx: any) => {
    const search = ctx.search as any;
    const meta = LIST_META[search.list as BrowseList];
    return {
      meta: [
        { title: `${meta.title} — UPIO` },
        { name: "description", content: meta.subtitle },
      ],
    };
  },
  component: BrowsePage,
});

function sortBusinesses(list: BrowseList, businesses: ReturnType<typeof useApprovedBusinesses>["businesses"]) {
  const arr = [...businesses];
  if (list === "newest") {
    arr.sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
  } else if (list === "rated") {
    arr.sort((a, b) => {
      const diff = Number(b.rating) - Number(a.rating);
      return diff !== 0 ? diff : b.reviews_count - a.reviews_count;
    });
  } else {
    arr.sort((a, b) => {
      const diff = b.reviews_count - a.reviews_count;
      return diff !== 0 ? diff : Number(b.rating) - Number(a.rating);
    });
  }
  return arr;
}

function BrowsePage() {
  const { list } = Route.useSearch();
  const { businesses, loading } = useApprovedBusinesses();
  const meta = LIST_META[list];
  const Icon = meta.icon;

  const sorted = useMemo(() => sortBusinesses(list, businesses), [list, businesses]);

  return (
    <MobileShell>
      <header className="px-5 pb-4 flex items-center gap-3 app-safe-top">
        <Link to="/" className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center press-scale">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-extrabold flex items-center gap-2 truncate">
            <Icon className="w-5 h-5 text-primary shrink-0" />
            {meta.title}
          </h1>
          <p className="text-xs text-muted-foreground">{meta.subtitle}</p>
        </div>
      </header>

      <div className="px-5 pb-8">
        {!loading && (
          <p className="text-xs text-muted-foreground font-medium mb-3">
            <b className="text-foreground font-extrabold">{sorted.length}</b>{" "}
            {sorted.length === 1 ? "biznes" : "biznese"}
          </p>
        )}

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-3xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm text-muted-foreground">Asnjë biznes për momentin.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((b) => (
              <BusinessCard key={b.id} b={b} variant="wide" />
            ))}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
