import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";

import {
  HistoryEntry,
  PaginatedResponse,
} from "@/types/api";

interface HistoryFilters {
  zone_id?: string;
  action?: string;
  resource_type?: string;
  page?: number;
  page_size?: number;
}

export function useHistory(
  filters: HistoryFilters = {}
) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  return useQuery({
    queryKey: ["history", filters],

    queryFn: () =>
      api<PaginatedResponse<HistoryEntry>>(
        `/history?${params.toString()}`
      ),

    staleTime: 0,
    refetchOnMount: "always",
  });
}