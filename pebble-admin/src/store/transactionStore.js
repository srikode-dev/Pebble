import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

const PAGE_SIZE = 25;
let latestRequest = 0; // a slow answer for an earlier filter must not replace a newer one

const mergeUnique = (existing, incoming) => {
  const seen = new Set(existing.map((item) => item._id));
  return [...existing, ...incoming.filter((item) => !seen.has(item._id))];
};

const cleanFilters = (filters = {}) =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== ""));

const useTransactionStore = create((set, get) => ({
  transactions: [],
  pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
  summary: { spent: 0, income: 0 },
  filters: {},
  archive: null,
  archivePagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
  archiveError: null,
  loading: true,
  loadingMore: false,
  loadingMoreArchive: false,
  error: null,

  /** filters: { month, date, from, to, type, accountId, categoryId } - all optional */
  fetchTransactions: async (filters) => {
    const cleaned = cleanFilters(filters);
    const request = ++latestRequest;
    set({ loading: true, loadingMore: false, error: null, filters: cleaned });
    try {
      const { data } = await axiosInstance.get("/transactions", { params: { ...cleaned, page: 1, limit: PAGE_SIZE } });
      if (request === latestRequest) {
        set({
          transactions: data.transactions,
          pagination: data.pagination ?? { page: 1, limit: PAGE_SIZE, total: data.transactions.length, totalPages: 1, hasMore: false },
          summary: data.summary ?? { spent: 0, income: 0 },
          loading: false,
        });
      }
    } catch (error) {
      if (request === latestRequest) set({ loading: false, error: errorMessage(error) });
    }
  },

  loadMoreTransactions: async () => {
    const { pagination, filters, loadingMore, loading } = get();
    if (loading || loadingMore || !pagination.hasMore) return;

    const request = latestRequest;
    const nextPage = pagination.page + 1;
    set({ loadingMore: true });
    try {
      const { data } = await axiosInstance.get("/transactions", { params: { ...filters, page: nextPage, limit: pagination.limit || PAGE_SIZE } });
      if (request === latestRequest) {
        set((state) => ({
          transactions: mergeUnique(state.transactions, data.transactions),
          pagination: data.pagination ?? { ...state.pagination, page: nextPage, hasMore: false },
          loadingMore: false,
        }));
      }
    } catch (error) {
      if (request === latestRequest) set({ loadingMore: false, error: errorMessage(error) });
    }
  },

  /** Loads the same list again from page 1 */
  refreshTransactions: () => get().fetchTransactions(get().filters),

  fetchArchive: async () => {
    set({ archiveError: null, loadingMoreArchive: false });
    try {
      const { data } = await axiosInstance.get("/transactions/archive", { params: { page: 1, limit: PAGE_SIZE } });
      set({
        archive: data.transactions,
        archivePagination: data.pagination ?? { page: 1, limit: PAGE_SIZE, total: data.transactions.length, totalPages: 1, hasMore: false },
      });
    } catch (error) {
      set({ archiveError: errorMessage(error) });
    }
  },

  loadMoreArchive: async () => {
    const { archivePagination, loadingMoreArchive } = get();
    if (loadingMoreArchive || !archivePagination.hasMore) return;

    const nextPage = archivePagination.page + 1;
    set({ loadingMoreArchive: true });
    try {
      const { data } = await axiosInstance.get("/transactions/archive", { params: { page: nextPage, limit: archivePagination.limit || PAGE_SIZE } });
      set((state) => ({
        archive: mergeUnique(state.archive ?? [], data.transactions),
        archivePagination: data.pagination ?? { ...state.archivePagination, page: nextPage, hasMore: false },
        loadingMoreArchive: false,
      }));
    } catch (error) {
      set({ loadingMoreArchive: false, archiveError: errorMessage(error) });
    }
  },

  /** Creates a new entry, or updates it when an id is given */
  saveTransaction: async (entry, id) => {
    try {
      if (id) await axiosInstance.put(`/transactions/${id}`, entry);
      else await axiosInstance.post("/transactions", entry);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  /** Deleted entries go to the archive. restoreTransaction brings them back. */
  deleteTransaction: async (id) => {
    try {
      await axiosInstance.delete(`/transactions/${id}`);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  restoreTransaction: async (id) => {
    try {
      await axiosInstance.post(`/transactions/${id}/restore`);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },
}));

export default useTransactionStore;
