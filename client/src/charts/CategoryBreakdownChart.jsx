import { useMemo } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { formatCurrency, safeNumber } from "./chartFormatters";
import { colorFor } from "./chartTheme";

const MAX_SLICES = 6;

// Accepts [{category|name|label, amount|value|total}] and tolerates bad rows.
function normalize(data) {
  const rows = (Array.isArray(data) ? data : [])
    .map((d) => ({
      name: d?.category ?? d?.name ?? d?.label ?? "Uncategorized",
      value: safeNumber(d?.amount ?? d?.value ?? d?.total),
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);

  if (rows.length <= MAX_SLICES) return rows;
  const top = rows.slice(0, MAX_SLICES - 1);
  const other = rows.slice(MAX_SLICES - 1).reduce((s, r) => s + r.value, 0);
  return [...top, { name: "Other", value: other }];
}

function CustomTooltip({ active, payload, total, currency }) {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0].payload;
  const pct = total ? ((value / total) * 100).toFixed(1) : "0.0";
  return (
    <div style={{ background: "#fff", color: "#172033", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13 }}>
      <strong>{name}</strong>
      <div>{formatCurrency(value, currency)} ({pct}%)</div>
    </div>
  );
}

export default function CategoryBreakdownChart({
  data,
  currency,
  height = 280,
  title = "Spending by category",
}) {
  const rows = useMemo(() => normalize(data), [data]);
  const total = useMemo(() => rows.reduce((s, r) => s + r.value, 0), [rows]);

  if (!rows.length) {
    return (
      <div className="chart-chart-empty" role="status">
        No spending recorded for this period.
      </div>
    );
  }

  return (
    <figure style={{ margin: 0 }} aria-label={title}>
      <div style={{ position: "relative", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius="58%"
              outerRadius="85%"
              paddingAngle={2}
              animationDuration={600}
            >
              {rows.map((r) => (
                <Cell key={r.name} fill={colorFor(r.name)} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip total={total} currency={currency} />} />
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value) => <span style={{ color: "#334155" }}>{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Total in the donut hole */}
        <div
          style={{
            position: "absolute",
            top: "38%",
            left: 0,
            right: 0,
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontSize: 12, color: "#64748b" }}>Total spent</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: "#172033" }}>
            {formatCurrency(total, currency)}
          </div>
        </div>
      </div>
    </figure>
  );
}