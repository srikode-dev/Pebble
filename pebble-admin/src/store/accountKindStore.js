import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

const useAccountKindStore = create((set) => ({
  kinds: [],
  loading: false,
  error: null,

  fetchKinds: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await axiosInstance.get("/account-kinds");
      set({ kinds: data.accountKinds, loading: false });
    } catch (error) {
      set({ loading: false, error: errorMessage(error) });
    }
  },

  createKind: async (kind) => {
    try {
      const { data } = await axiosInstance.post("/account-kinds", kind);
      set((state) => ({ kinds: [...state.kinds, data.accountKind] }));
      return { success: true, accountKind: data.accountKind };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },

  updateKind: async (id, changes) => {
    try {
      const { data } = await axiosInstance.patch(`/account-kinds/${id}`, changes);
      set((state) => ({
        kinds: state.kinds.map((item) => (item._id === id ? data.accountKind : item)),
      }));
      return { success: true, accountKind: data.accountKind };
    } catch (error) {
      return { success: false, message: errorMessage(error) };
    }
  },
}));

export default useAccountKindStore;
