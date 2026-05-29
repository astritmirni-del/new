import React, { useState, useMemo } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface Business {
  id: string;
  name: string;
  city?: string;
  category?: string;
  status?: string;
  rating?: number;
}

interface BusinessSearchSelectProps {
  businesses: Business[];
  value: string | null;
  onChange: (businessId: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function BusinessSearchSelect({
  businesses,
  value,
  onChange,
  placeholder = "Kërko biznesin...",
  disabled = false,
}: BusinessSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedBusiness = businesses.find((b) => b.id === value);

  // Filter and sort businesses based on search
  const filteredBusinesses = useMemo(() => {
    if (!search) return businesses;

    const lowerSearch = search.toLowerCase();
    return businesses
      .filter((b) => {
        const nameMatch = b.name.toLowerCase().includes(lowerSearch);
        const cityMatch = b.city?.toLowerCase().includes(lowerSearch) || false;
        const categoryMatch =
          b.category?.toLowerCase().includes(lowerSearch) || false;
        return nameMatch || cityMatch || categoryMatch;
      })
      .sort((a, b) => {
        // Prioritize name matches
        const aNameMatch = a.name
          .toLowerCase()
          .startsWith(lowerSearch.toLowerCase());
        const bNameMatch = b.name
          .toLowerCase()
          .startsWith(lowerSearch.toLowerCase());
        if (aNameMatch && !bNameMatch) return -1;
        if (!aNameMatch && bNameMatch) return 1;
        return a.name.localeCompare(b.name);
      });
  }, [businesses, search]);

  // Group businesses by status
  const groupedBusinesses = useMemo(() => {
    const groups: { [key: string]: Business[] } = {
      approved: [],
      pending: [],
      rejected: [],
      other: [],
    };

    filteredBusinesses.forEach((b) => {
      const status = (b.status || "other") as keyof typeof groups;
      if (status in groups) {
        groups[status].push(b);
      } else {
        groups.other.push(b);
      }
    });

    return groups;
  }, [filteredBusinesses]);

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "approved":
        return "bg-green-50 text-green-700";
      case "pending":
        return "bg-yellow-50 text-yellow-700";
      case "rejected":
        return "bg-red-50 text-red-700";
      default:
        return "bg-gray-50 text-gray-700";
    }
  };

  const getStatusLabel = (status?: string) => {
    switch (status) {
      case "approved":
        return "Aprovuar";
      case "pending":
        return "Në pritje";
      case "rejected":
        return "Refuzuar";
      default:
        return "Tjera";
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          <span className="truncate">
            {selectedBusiness ? (
              <span className="flex items-center gap-2">
                <span>{selectedBusiness.name}</span>
                {selectedBusiness.city && (
                  <span className="text-xs text-gray-500">
                    ({selectedBusiness.city})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-gray-500">{placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={placeholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandEmpty>Nuk u gjet biznes.</CommandEmpty>
          <CommandList>
            {groupedBusinesses.approved.length > 0 && (
              <CommandGroup
                heading="Aprovuar"
                className="text-xs font-semibold uppercase tracking-wide"
              >
                {groupedBusinesses.approved.map((business) => (
                  <CommandItem
                    key={business.id}
                    value={business.id}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? "" : currentValue);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === business.id
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <div className="flex flex-1 items-center justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-medium">{business.name}</p>
                        {business.city && (
                          <p className="text-xs text-gray-500">
                            {business.city}
                            {business.category && ` • ${business.category}`}
                          </p>
                        )}
                      </div>
                      {business.rating && (
                        <span className="text-xs font-semibold text-yellow-600">
                          ⭐ {business.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {groupedBusinesses.pending.length > 0 && (
              <CommandGroup heading="Në pritje">
                {groupedBusinesses.pending.map((business) => (
                  <CommandItem
                    key={business.id}
                    value={business.id}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? "" : currentValue);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === business.id
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <div className="flex flex-1 items-center justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-medium">{business.name}</p>
                        {business.city && (
                          <p className="text-xs text-gray-500">
                            {business.city}
                          </p>
                        )}
                      </div>
                      <span className="text-xs rounded-full bg-yellow-100 text-yellow-800 px-2 py-0.5">
                        Në pritje
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {groupedBusinesses.rejected.length > 0 && (
              <CommandGroup heading="Refuzuar">
                {groupedBusinesses.rejected.map((business) => (
                  <CommandItem
                    key={business.id}
                    value={business.id}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? "" : currentValue);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === business.id
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <p className="font-medium">{business.name}</p>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {groupedBusinesses.other.length > 0 && (
              <CommandGroup heading="Tjera">
                {groupedBusinesses.other.map((business) => (
                  <CommandItem
                    key={business.id}
                    value={business.id}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? "" : currentValue);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === business.id
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <p className="font-medium">{business.name}</p>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
