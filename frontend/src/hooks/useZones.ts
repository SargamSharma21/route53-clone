"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";
import {
  HostedZone,
  PaginatedResponse,
} from "@/types/api";

export interface ZoneInput {
  domain_name: string;
  zone_type: "public" | "private";
  comment: string;
  tier: "standard" | "advanced";
}

interface ZoneFilters {
  search?: string;
  zone_type?: string;
  tier?: string;
  page?: number;
  page_size?: number;
}

export function useZones(filters: ZoneFilters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  return useQuery({
    queryKey: ["zones", filters],
    queryFn: () =>
      api<PaginatedResponse<HostedZone>>(
        `/zones?${params.toString()}`
      ),
  });
}

export function useZone(zoneId: string) {
  return useQuery({
    queryKey: ["zones", zoneId],
    queryFn: () => api<HostedZone>(`/zones/${zoneId}`),
    enabled: Boolean(zoneId),
  });
}

export function useCreateZone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ZoneInput) =>
      api<HostedZone>("/zones", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["zones"],
      }),
  });
}

export function useUpdateZone(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      data: Partial<Pick<ZoneInput, "comment" | "tier">>
    ) =>
      api<HostedZone>(`/zones/${zoneId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["zones"],
      }),
  });
}

export function useDeleteZone() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (zoneId: string) =>
      api<void>(`/zones/${zoneId}`, {
        method: "DELETE",
      }),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["zones"],
      }),
  });
}