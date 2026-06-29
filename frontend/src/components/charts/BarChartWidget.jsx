import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import { formatNumber } from '../../lib/utils'

const CustomTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.fill }} className="font-medium">
          {p.name}: {formatter ? formatter(p.value) : formatNumber(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function BarChartWidget({ data, bars, formatter }) {
  // bars: [{ dataKey, name, color }]
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={16} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
        <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={formatNumber} />
        <Tooltip content={<CustomTooltip formatter={formatter} />} />
        {bars.map(({ dataKey, name, color }) => (
          <Bar key={dataKey} dataKey={dataKey} name={name} fill={color} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
