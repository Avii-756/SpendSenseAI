import { useMemo } from "react";
import { ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, Legend, AreaChart, Area } from "recharts";
import { formatCurrency, formatMonth, safeNumber } from "./chartFormatters";
import { INCOME_COLOR, EXPENSE_COLOR } from "./chartTheme";

const AXIS_TICK = { fontSize: 12, fill: "#64748b" };

// Accepts [{month, income?, expense|expenses|spend|amount}].
function normalize(data) {
  return (Array.isArray(data) ? data : []).map((d) => ({
    month: d?.month ?? d?.date ?? d?.label ?? "",
    income: safeNumber(d?.income),
    expense: safeNumber(d?.expense ?? d?.expenses ?? d?.spend ?? d?.amount ?? d?.total),
  }));
}

function CustomTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13 }}>
      <strong style={{ color: "#172033" }}>{formatMonth(label)}</strong>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value, currency)}
        </div>
      ))}
    </div>
  );
}

export default function MonthlyTrendChart({
  data,
  currency,
  showIncome = true,
  height = 280,
  title = "Monthly trend",
}) {
  const rows = useMemo(() => normalize(data), [data]);
  const drawIncome = showIncome && rows.some((r) => r.income > 0);

  if (!rows.length) {
    return (
      <div className="chart-chart-empty" role="status">
        No monthly data yet. Add transactions to see your trend.
      </div>
    );
  }

  return (
    <figure style={{ margin: 0 }} aria-label={title}>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={EXPENSE_COLOR} stopOpacity={0.35} />
                <stop offset="95%" stopColor={EXPENSE_COLOR} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={INCOME_COLOR} stopOpacity={0.3} />
                <stop offset="95%" stopColor={INCOME_COLOR} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="month" tickFormatter={formatMonth} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis
              tickFormatter={(v) => formatCurrency(v, currency)}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={84}
            />
            <Tooltip content={<CustomTooltip currency={currency} />} />
            <Legend
              iconType="circle"
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value) => <span style={{ color: "#334155" }}>{value}</span>}
            />
            {drawIncome && (
              <Area
                type="monotone"
                dataKey="income"
                name="Income"
                stroke={INCOME_COLOR}
                strokeWidth={2}
                fill="url(#gIncome)"
                animationDuration={600}
              />
            )}
            <Area
              type="monotone"
              dataKey="expense"
              name="Expenses"
              stroke={EXPENSE_COLOR}
              strokeWidth={2}
              fill="url(#gExpense)"
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}