"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";

import {
  DNSRecord,
  PaginatedResponse,
} from "@/types/api";

export interface RecordInput {
  name: string;
  record_type: string;
  values: string[];
  ttl: number;
  routing_policy: string;
  routing_config: Record<string, unknown>;
  set_identifier: string;
  is_protected: boolean;
  comment: string;
  is_alias: boolean;
  alias_target: string | null;
  health_check_id: string | null;
}

interface RecordFilters {
  search?: string;
  record_type?: string;
  routing_policy?: string;
  is_protected?: boolean;
  page?: number;
  page_size?: number;
}

export function useRecords(
  zoneId: string,
  filters: RecordFilters = {}
) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  return useQuery({
    queryKey: ["records", zoneId, filters],

    queryFn: () =>
      api<PaginatedResponse<DNSRecord>>(
        `/zones/${zoneId}/records?${params.toString()}`
      ),

    enabled: Boolean(zoneId),
  });
}

export function useRecord(
  zoneId: string,
  recordId: string
) {
  return useQuery({
    queryKey: ["records", zoneId, recordId],

    queryFn: () =>
      api<DNSRecord>(
        `/zones/${zoneId}/records/${recordId}`
      ),

    enabled: Boolean(zoneId && recordId),
  });
}

export function useCreateRecord(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RecordInput) =>
      api<DNSRecord>(
        `/zones/${zoneId}/records`,
        {
          method: "POST",
          body: JSON.stringify(data),
        }
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["records", zoneId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["zones"],
        }),
      ]);
    },
  });
}

export function useUpdateRecord(
  zoneId: string,
  recordId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      data: Partial<
        Omit<RecordInput, "name" | "record_type">
      >
    ) =>
      api<DNSRecord>(
        `/zones/${zoneId}/records/${recordId}`,
        {
          method: "PATCH",
          body: JSON.stringify(data),
        }
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["records", zoneId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["zones"],
        }),
      ]);
    },
  });
}

export function useDeleteRecord(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recordId: string) =>
      api<void>(
        `/zones/${zoneId}/records/${recordId}`,
        {
          method: "DELETE",
        }
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["records", zoneId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["zones"],
        }),
      ]);
    },
  });
}

export function useBulkCreateRecords(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (records: RecordInput[]) =>
      api<unknown>(
        `/zones/${zoneId}/records/bulk`,
        {
          method: "POST",
          body: JSON.stringify({ records }),
        }
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["records", zoneId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["zones"],
        }),
      ]);
    },
  });
}

export function useBulkDeleteRecords(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recordIds: string[]) =>
      api<unknown>(
        `/zones/${zoneId}/records/bulk-delete`,
        {
          method: "POST",
          body: JSON.stringify({
            record_ids: recordIds,
          }),
        }
      ),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["records", zoneId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["zones"],
        }),
      ]);
    },
  });
}