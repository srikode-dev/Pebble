import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let latestRequest = 0; // a slow answer for an earlier month must not replace a newer one
let inFlightMonth = null;
let inFlightPromise = null;

const useAccountStore = create((set) => ({
  accounts: [],
  loading: true,
  error: null,

  /** month is optional, for example "2027-01" */
  fetchAccounts: (month) => {
    const key = month ?? "";
    if (inFlightPromise && inFlightMonth === key) return inFlightPromise;

    const request = ++latestRequest;
    set({ loading: true, error: null });
    inFlightMonth = key;
    inFlightPromise = axiosInstance
      .get("/accounts", { params: { month } })
      .then(({ data }) => {
        if (request === latestRequest) set({ accounts: data.accounts, loading: false });
      })
      .catch((error) => {
        if (request === latestRequest) set({ loading: false, error: errorMessage(error) });
      })
      .finally(() => {
        inFlightPromise = null;
        inFlightMonth = null;
      });

    return inFlightPromise;
  },

  createAccount: async (account) => {
    try {
      const { data } = await axiosInstance.post("/accounts", account);
      return { success: true, account: data.account };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  updateAccount: async (id, changes) => {
    try {
      const { data } = await axiosInstance.patch(`/accounts/${id}`, changes);
      return { success: true, account: data.account };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },
}));

export default useAccountStore;
