import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export interface ChartDatum {
  name: string;
  value: number;
  color?: string;
}

const DEFAULT_PALETTE = [
  "#008A65",
  "#2696C2",
  "#EA751B",
  "#BE3797",
  "#6366F1",
  "#E11D48",
];

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-44 text-sm text-muted-foreground text-center px-4">
      {message}
    </div>
  );
}

export function StatusBarChart({
  title,
  subtitle,
  data,
  emptyMessage = "No data available.",
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  emptyMessage?: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {total === 0 ? (
        <EmptyChart message={emptyMessage} />
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <RechartsTooltip
                cursor={{ fill: "var(--muted)", opacity: 0.45 }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "0.5rem",
                  color: "var(--popover-foreground)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function StatusPieChart({
  title,
  subtitle,
  data,
  emptyMessage = "No data available.",
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  emptyMessage?: string;
}) {
  const nonZero = data.filter((d) => d.value > 0);
  const total = nonZero.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {total === 0 ? (
        <EmptyChart message={emptyMessage} />
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="h-44 w-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={2}
                >
                  {nonZero.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "0.5rem",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 w-full space-y-1.5">
            {data.map((item, idx) => {
              const color = item.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-foreground truncate">{item.name}</span>
                  </div>
                  <span className="font-bold text-foreground tabular-nums">{item.value}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
