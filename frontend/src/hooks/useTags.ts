import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/lib/api";
import { ZoneTag } from "@/types/api";

interface TagInput {
  key: string;
  value: string;
}

export function useTags(zoneId: string) {
  return useQuery({
    queryKey: ["tags", zoneId],
    queryFn: () =>
      api<ZoneTag[]>(`/zones/${zoneId}/tags`),
    enabled: !!zoneId,
  });
}

export function useCreateTag(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: TagInput) =>
      api<ZoneTag>(`/zones/${zoneId}/tags`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["tags", zoneId],
      }),
  });
}

export function useUpdateTag(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tagId,
      value,
    }: {
      tagId: string;
      value: string;
    }) =>
      api<ZoneTag>(
        `/zones/${zoneId}/tags/${tagId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ value }),
        }
      ),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["tags", zoneId],
      }),
  });
}

export function useDeleteTag(zoneId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tagId: string) =>
      api(
        `/zones/${zoneId}/tags/${tagId}`,
        {
          method: "DELETE",
        }
      ),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["tags", zoneId],
      }),
  });
}