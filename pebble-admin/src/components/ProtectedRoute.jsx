import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "../store/authStore.js";

/** Sends people to the right first step: log in, then set a password, then add accounts. */
export default function ProtectedRoute({ children }) {
  const { user } = useAuthStore();
  const { pathname } = useLocation();

  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword && pathname !== "/set-password") return <Navigate to="/set-password" replace />;
  if (!user.mustChangePassword && !user.defaultAccountId && pathname !== "/setup") return <Navigate to="/setup" replace />;

  return children;
}
