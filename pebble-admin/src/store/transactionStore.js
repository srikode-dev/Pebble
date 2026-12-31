import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let latestRequest = 0; // a slow answer for an earlier month must not replace a newer one

const useTransactionStore = create((set, get) => ({
  transactions: [],
  filters: {},
  archive: null,
  archiveError: null,
  loading: true,
  error: null,

  /** filters: { month, type, accountId, categoryId } - all optional */
  fetchTransactions: async (filters) => {
    const request = ++latestRequest;
    set({ loading: true, error: null, filters });
    try {
      const { data } = await axiosInstance.get("/transactions", { params: filters });
      if (request === latestRequest) set({ transactions: data.transactions, loading: false });
    } catch (error) {
      if (request === latestRequest) set({ loading: false, error: errorMessage(error) });
    }
  },

  /** Loads the same list again */
  refreshTransactions: () => get().fetchTransactions(get().filters),

  fetchArchive: async () => {
    set({ archiveError: null });
    try {
      const { data } = await axiosInstance.get("/transactions/archive");
      set({ archive: data.transactions });
    } catch (error) {
      set({ archiveError: errorMessage(error) });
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
