import "./StatCard.scss";

export default function StatCard({ title, value, level }) {
  let status = level || "good";

  if (!level) {
    const num = parseFloat(value);
    if (!isNaN(num)) {
      if (num >= 80) status = "critical";
      else if (num >= 60) status = "warning";
      else status = "good";
    }
  }

  return (
    <div className={`stat-card stat-card--${status}`}>
      <h4 className="stat-card__title">{title}</h4>
      <p className="stat-card__value">{value}</p>
    </div>
  );
}