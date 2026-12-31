import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

const useCategoryStore = create((set) => ({
  categories: [],
  loading: true,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await axiosInstance.get("/categories");
      set({ categories: data.categories, loading: false });
    } catch (error) {
      set({ loading: false, error: errorMessage(error) });
    }
  },
}));

export default useCategoryStore;
