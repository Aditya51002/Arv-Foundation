import { Navigate, useLocation } from "react-router-dom";
import { STORAGE_KEYS } from "../constants/storageKeys.js";
import { logoutAdmin } from "../utils/adminAuth.js";

const AdminProtectedRoute = ({ children }) => {
  const location = useLocation();
  const token = localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location, loginType: "admin" }} />;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (payload.exp * 1000 < Date.now()) {
      logoutAdmin();
      return <Navigate to="/login" replace state={{ from: location, loginType: "admin" }} />;
    }
  } catch {
    logoutAdmin();
    return <Navigate to="/login" replace state={{ from: location, loginType: "admin" }} />;
  }

  return children;
};

export default AdminProtectedRoute;
