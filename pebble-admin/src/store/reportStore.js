import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let latestRequest = 0; // a slow answer for an earlier month must not replace a newer one

const useReportStore = create((set) => ({
  dashboard: null,
  monthly: null,
  error: null,

  fetchDashboard: async () => {
    set({ error: null });
    try {
      const { data } = await axiosInstance.get("/reports/dashboard");
      set({ dashboard: data });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  fetchMonthly: async (month) => {
    const request = ++latestRequest;
    set({ error: null });
    try {
      const { data } = await axiosInstance.get("/reports/monthly", { params: { month } });
      if (request === latestRequest) set({ monthly: data });
    } catch (error) {
      if (request === latestRequest) set({ error: errorMessage(error) });
    }
  },
}));

export default useReportStore;
