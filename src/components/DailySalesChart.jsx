import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatBaht, formatBahtShort, formatThaiDate } from '../lib/metrics'
import { COLORS } from '../lib/theme'

// เส้นรายวัน: สีอ่อน เส้นบาง เป็นพื้นหลัง | เส้นค่าเฉลี่ย 7 วัน: สีเข้ม เส้นหนา เป็นตัวหลัก

function DailySalesChart({ data }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="mb-4 font-semibold text-stone-800">ยอดขายรายวัน</h2>
      <div className="h-64 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={COLORS.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(d) => formatThaiDate(d, 'short')}
              tick={{ fontSize: 12, fill: COLORS.axisText }}
              tickLine={false}
              axisLine={{ stroke: COLORS.axisLine }}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={formatBahtShort}
              tick={{ fontSize: 12, fill: COLORS.axisText }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip
              labelFormatter={(d) => formatThaiDate(d, 'full')}
              formatter={(value, name) => [formatBaht(value), name]}
              itemStyle={{ color: COLORS.label }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="plainline"
              wrapperStyle={{ fontSize: 13, paddingBottom: 8 }}
              formatter={(name) => <span style={{ color: COLORS.label }}>{name}</span>}
            />
            <Line
              name="ยอดขายรายวัน"
              type="linear"
              dataKey="sales"
              stroke={COLORS.dailyLine}
              strokeWidth={1}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              name="ค่าเฉลี่ย 7 วัน"
              type="monotone"
              dataKey="avg"
              stroke={COLORS.green}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default DailySalesChart
