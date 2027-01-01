import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let inFlight = null;

const useCategoryStore = create((set, get) => ({
  categories: [],
  loaded: false,
  loading: true,
  error: null,

  fetchCategories: (force = false) => {
    if (!force && (get().loaded || inFlight)) return inFlight ?? Promise.resolve();

    set({ loading: true, error: null });
    inFlight = axiosInstance
      .get("/categories")
      .then(({ data }) => {
        set({ categories: data.categories, loaded: true, loading: false });
      })
      .catch((error) => {
        set({ loading: false, error: errorMessage(error) });
      })
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  },

  createCategory: async (category) => {
    try {
      const { data } = await axiosInstance.post("/categories", category);
      set((state) => ({ categories: [...state.categories, data.category], loaded: true }));
      return { success: true, category: data.category };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  updateCategory: async (id, changes) => {
    try {
      const { data } = await axiosInstance.patch(`/categories/${id}`, changes);
      set((state) => ({
        categories: state.categories.map((item) => (item._id === id ? data.category : item)),
      }));
      return { success: true, category: data.category };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },
}));

export default useCategoryStore;
