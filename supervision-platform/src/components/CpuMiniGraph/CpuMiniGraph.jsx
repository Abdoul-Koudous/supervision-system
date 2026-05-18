import "./CpuMiniGraph.scss";

export default function CpuMiniGraph({ value = 0 }) {
  const base = value;

  const data = [
    base,
    base + Math.random() * 10 - 5,
    base + Math.random() * 15 - 7,
    base + Math.random() * 20 - 10,
    base + Math.random() * 10 - 5,
    base + Math.random() * 12 - 6,
    base,
  ].map((v) => Math.max(0, Math.min(100, v)));

  const getLevel = (v) => {
    if (v >= 80) return "critical";
    if (v >= 60) return "warning";
    return "success";
  };

  return (
    <div className="cpu-graph">
      {data.map((v, i) => (
        <div
          key={i}
          className={`bar ${getLevel(v)}`}
          style={{
            height: `${v}%`,
            opacity: 0.4 + v / 150,
          }}
        />
      ))}
    </div>
  );
}