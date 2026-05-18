import "./AlertBadge.scss";

export default function AlertBadge({ type, text }) {
  return <span className={`badge ${type}`}>{text}</span>;
}