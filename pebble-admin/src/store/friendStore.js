import { create } from "zustand";
import axiosInstance, { errorMessage } from "../api/axiosInstance.js";

/** Runs a change, then loads the list again so it shows the new state */
const changeThenRefresh = async (request, refresh) => {
  try {
    await request();
    await refresh();
    return { success: true };
  } catch (error) {
    return { success: false, message: errorMessage(error) };
  }
};

const useFriendStore = create((set, get) => ({
  friends: null,
  error: null,

  fetchFriends: async () => {
    set({ error: null });
    try {
      const { data } = await axiosInstance.get("/friends");
      set({ friends: data.friends });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  addFriend: (friend) => changeThenRefresh(() => axiosInstance.post("/friends", friend), get().fetchFriends),

  setFriendActive: (id, isActive) => changeThenRefresh(() => axiosInstance.patch(`/friends/${id}`, { isActive }), get().fetchFriends),

  resetFriendPassword: (id, temporaryPassword) =>
    changeThenRefresh(() => axiosInstance.post(`/friends/${id}/reset-password`, { temporaryPassword }), get().fetchFriends),
}));

export default useFriendStore;
