import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let latestRequest = 0; // a slow answer for an earlier month must not replace a newer one

const useAccountStore = create((set) => ({
  accounts: [],
  loading: true,
  error: null,

  /** month is optional, for example "2027-01" */
  fetchAccounts: async (month) => {
    const request = ++latestRequest;
    set({ loading: true, error: null });
    try {
      const { data } = await axiosInstance.get("/accounts", { params: { month } });
      if (request === latestRequest) set({ accounts: data.accounts, loading: false });
    } catch (error) {
      if (request === latestRequest) set({ loading: false, error: errorMessage(error) });
    }
  },

  createAccount: async (account) => {
    try {
      await axiosInstance.post("/accounts", account);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  updateAccount: async (id, changes) => {
    try {
      await axiosInstance.patch(`/accounts/${id}`, changes);
      return { success: true };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },
}));

export default useAccountStore;
