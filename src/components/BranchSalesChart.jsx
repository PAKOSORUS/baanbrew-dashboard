import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatBaht, formatBahtShort } from '../lib/metrics'
import { COLORS } from '../lib/theme'

// แท่งแนวนอน: ชื่อสาขาอ่านง่าย และข้อมูลเรียงมากไปน้อยจากบนลงล่าง
function BranchSalesChart({ data }) {
  const height = Math.max(160, data.length * 56)

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="mb-4 font-semibold text-stone-800">ยอดขายแยกสาขา</h2>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 80, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={formatBahtShort}
              tick={{ fontSize: 12, fill: COLORS.axisText }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="branch"
              tick={{ fontSize: 13, fill: COLORS.label }}
              tickLine={false}
              axisLine={{ stroke: COLORS.axisLine }}
              width={84}
            />
            <Tooltip
              cursor={{ fill: COLORS.hover }}
              formatter={(value) => [formatBaht(value), 'ยอดขาย']}
            />
            <Bar dataKey="sales" fill={COLORS.accent} radius={[0, 4, 4, 0]} barSize={24}>
              <LabelList
                dataKey="sales"
                position="right"
                formatter={(v) => formatBaht(v, 0)}
                style={{ fontSize: 12, fill: COLORS.label }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default BranchSalesChart
