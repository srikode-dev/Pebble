import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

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
    set({ error: null });
    try {
      const { data } = await axiosInstance.get("/reports/monthly", { params: { month } });
      set({ monthly: data });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },
}));

export default useReportStore;
