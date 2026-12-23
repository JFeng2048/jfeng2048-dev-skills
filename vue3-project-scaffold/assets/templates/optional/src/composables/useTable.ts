import { computed, ref, watch } from "vue";
import { usePagination } from "./usePagination";
import { useLatestQuery } from "./useLatestQuery";

// Translate API field names and cursor conventions outside this helper.
export function useTable<T>(
  read: (
    params: { keyword: string; page: number; size: number },
    signal: AbortSignal,
  ) => Promise<{ rows: T[]; total: number }>,
  initialSize: number,
) {
  const pagination = usePagination(initialSize);
  const keyword = ref("");
  const query = useLatestQuery(read);
  const params = computed(() => ({
    keyword: keyword.value,
    page: pagination.page.value,
    size: pagination.size.value,
  }));
  const reload = () => query.run(params.value);
  watch(
    keyword,
    () => {
      pagination.page.value = 1;
    },
    { flush: "sync" },
  );
  watch(params, reload, { immediate: true });
  watch(query.data, (result) => {
    if (!result) return;
    pagination.total.value = result.total;
    pagination.setPage(pagination.page.value);
  });
  return {
    keyword,
    pagination,
    reload,
    rows: computed(() => query.data.value?.rows ?? []),
    loading: query.loading,
    initialLoading: query.initialLoading,
    refreshing: query.refreshing,
    empty: computed(
      () =>
        query.hasLoaded.value &&
        !query.loading.value &&
        !query.error.value &&
        query.data.value?.rows.length === 0,
    ),
    error: query.error,
  };
}
