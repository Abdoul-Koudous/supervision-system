import { Navigate } from "react-router-dom";

export default function PrivateRoute({ children }) {
  const isAuthenticated = localStorage.getItem("netctrl_auth") === "true";
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}