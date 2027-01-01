import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

let inFlight = null;

const useAccountKindStore = create((set, get) => ({
  kinds: [],
  loaded: false,
  loading: false,
  error: null,

  fetchKinds: (force = false) => {
    if (!force && (get().loaded || inFlight)) return inFlight ?? Promise.resolve();

    set({ loading: true, error: null });
    inFlight = axiosInstance
      .get("/account-kinds")
      .then(({ data }) => {
        set({ kinds: data.accountKinds, loaded: true, loading: false });
      })
      .catch((error) => {
        set({ loading: false, error: errorMessage(error) });
      })
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  },

  createKind: async (kind) => {
    try {
      const { data } = await axiosInstance.post("/account-kinds", kind);
      set((state) => ({ kinds: [...state.kinds, data.accountKind], loaded: true }));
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
