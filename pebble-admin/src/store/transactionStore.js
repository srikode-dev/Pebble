import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

const useTransactionStore = create((set) => ({
  transactions: [],
  loading: true,
  error: null,

  /** filters: { month, type, accountId, categoryId } - all optional */
  fetchTransactions: async (filters) => {
    set({ loading: true, error: null });
    try {
      const { data } = await axiosInstance.get("/transactions", { params: filters });
      set({ transactions: data.transactions, loading: false });
    } catch (error) {
      set({ loading: false, error: errorMessage(error) });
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
