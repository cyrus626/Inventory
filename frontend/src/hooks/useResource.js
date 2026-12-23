import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// export function useResourceList(key, api, params) {
//   return useQuery({ queryKey: [key, params], queryFn: () => api.list(params) });
// }

export function useResourceList(key, api, params, options = {}) {
  return useQuery({ queryKey: [key, params], queryFn: () => api.list(params), ...options });
}

export function useResourceMutations(key, api, label) {
  const queryClient = useQueryClient();

  // Marks every cached "key" list as stale, so it refetches.
  const refresh = () => queryClient.invalidateQueries({ queryKey: [key] });

  const create = useMutation({
    mutationFn: api.create,
    onSuccess: () => {
      refresh();
      toast.success(`${label} created`);
    },
  });

  const update = useMutation({
    mutationFn: ({ id, body }) => api.update(id, body),
    onSuccess: () => {
      refresh();
      toast.success(`${label} updated`);
    },
  });

  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: () => {
      refresh();
      toast.success(`${label} deleted`);
    },
  });

  return { create, update, remove };
}