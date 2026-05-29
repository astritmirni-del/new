import React, { useState } from "react";
import { toast } from "sonner";
import { saveLocalVerificationOverride } from "@/lib/verification";

type Entity = "business" | "user";

export default function VerificationToggle({
  entity,
  id,
  currentTier,
  onUpdated,
}: {
  entity: Entity;
  id: string;
  currentTier?: string | null;
  onUpdated?: (tier: string | null) => void;
}) {
  const [loading, setLoading] = useState(false);

  // Simple UUID v4 validation
  function isValidUUID(uuid: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid);
  }

  const setTier = async (tier: string | null) => {
    if (!isValidUUID(id) && !/^b\d+$|^u\d+$/.test(id)) {
      toast.error("ID e pavlefshme për verifikim (UUID kërkohet)");
      return;
    }

    setLoading(true);
    try {
      saveLocalVerificationOverride(entity === "business" ? "business" : "user", id, (tier ?? "unverified") as "unverified" | "blue" | "gold");
      toast.success("Caktimi u përditësua");
      onUpdated?.(tier);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        disabled={loading}
        onClick={() => void setTier(null)}
        className={`px-3 py-1 rounded-lg ${!currentTier ? "bg-gray-200" : "bg-transparent"}`}
      >
        Unverified
      </button>
      <button
        disabled={loading}
        onClick={() => void setTier("blue")}
        className={`px-3 py-1 rounded-lg ${currentTier === "blue" ? "bg-blue-600 text-white" : "bg-transparent"}`}
      >
        Blue
      </button>
      <button
        disabled={loading}
        onClick={() => void setTier("gold")}
        className={`px-3 py-1 rounded-lg ${currentTier === "gold" ? "bg-amber-400 text-white" : "bg-transparent"}`}
      >
        Gold
      </button>
    </div>
  );
}
