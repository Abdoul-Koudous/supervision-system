import { FiCheckCircle, FiAlertTriangle, FiInfo } from "react-icons/fi";
import "./Toast.scss";

const icons = {
  success: <FiCheckCircle />,
  error:   <FiAlertTriangle />,
  info:    <FiInfo />,
};

export default function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.type}`}>
      <span className="toast-icon">{icons[toast.type]}</span>
      <span className="toast-message">{toast.message}</span>
    </div>
  );
}