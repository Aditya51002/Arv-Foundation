import { Navigate, useLocation } from "react-router-dom";
import { STORAGE_KEYS } from "../constants/storageKeys.js";

const ProtectedRoute = ({ children, role = "user" }) => {
  const location = useLocation();

  const tokenKey = role === "admin" ? STORAGE_KEYS.ADMIN_TOKEN : STORAGE_KEYS.USER_TOKEN;
  const token = localStorage.getItem(tokenKey);
  const redirectState =
    role === "admin" ? { from: location, loginType: "admin" } : { from: location };

  if (!token) {
    return <Navigate to="/login" replace state={redirectState} />;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const isExpired = payload.exp * 1000 < Date.now();

    if (isExpired) {
      localStorage.removeItem(tokenKey);
      return <Navigate to="/login" replace state={redirectState} />;
    }
  } catch {
    localStorage.removeItem(tokenKey);
    return <Navigate to="/login" replace state={redirectState} />;
  }

  return children;
};

export default ProtectedRoute;
