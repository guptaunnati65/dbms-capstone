import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const CHART_COLORS = [
  '#1e3a8a',
  '#7c3aed',
  '#4f46e5',
  '#a78bfa',
  '#0f172a',
  '#6366f1',
  '#8b5cf6',
  '#334155',
];

export const MonthlyIssueChart = ({ data = [] }) => (
  <div className="card-surface p-6">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="text-base font-bold text-navy-900">Monthly Circulation Statistics</h3>
        <p className="text-xs text-slate-500">Books issued vs returned over the last 6 months</p>
      </div>
    </div>
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ede9fe" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #ddd6fe',
              boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Bar dataKey="issued" name="Books Issued" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
          <Bar dataKey="returned" name="Books Returned" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

export const CategoryDistributionChart = ({ data = [] }) => (
  <div className="card-surface p-6">
    <div className="mb-4">
      <h3 className="text-base font-bold text-navy-900">Book Category Distribution</h3>
      <p className="text-xs text-slate-500">Collection titles grouped by subject category</p>
    </div>
    {data.length === 0 ? (
      <div className="h-72 flex items-center justify-center text-sm text-slate-400">
        No category data available
      </div>
    ) : (
      <div className="h-72 w-full flex flex-col sm:flex-row items-center gap-4">
        <div className="w-full sm:w-3/5 h-56 sm:h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="books"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
              >
                {data.map((entry, idx) => (
                  <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val, _name, item) => [
                  `${val} titles (${item.payload.copies} copies)`,
                  item.payload.name,
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #ddd6fe',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="w-full sm:w-2/5 space-y-2 max-h-60 overflow-y-auto pr-1">
          {data.map((cat, idx) => (
            <div key={cat.name} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <span className="font-medium text-slate-700 truncate">{cat.name}</span>
              </div>
              <span className="font-bold text-navy-900 ml-2 shrink-0">{cat.books}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);
