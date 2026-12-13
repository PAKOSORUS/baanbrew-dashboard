// =============================================================
// CustomerSection — ส่วน "ลูกค้าสมาชิก" ของ Baanbrew Dashboard
// โหลด /customers_clean.csv และ /sales.csv เอง (ไม่ต้องส่ง props)
// ใช้งาน: import CustomerSection from './components/CustomerSection'
//         แล้ววาง <CustomerSection /> ใน App.jsx
// =============================================================
import { useEffect, useMemo, useState } from 'react'
import Papa from 'papaparse'
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  AGE_ORDER, countBy, customerKpis, firstJoinByBranch, monthlySignups,
} from '../lib/customerMetrics'

// ---------- สีและรูปแบบตัวเลข ----------
const PRIMARY = '#006241'       // สีหลักสีเดียวของทุกกราฟในส่วนนี้
const PRIMARY_LIGHT = '#a9d3c2' // สีเดียวกันแบบอ่อน = เดือนที่ข้อมูลไม่ครบ (บอกในข้อความสรุปและ tooltip ด้วย)
const GRID = '#e7e5e4'
const AXIS = '#78716c'
const LABEL = '#44403c'

const num = (v) => Math.round(v).toLocaleString('th-TH')
const baht = (v) => `฿${num(v)}`
const pct = (v) => `${(v * 100).toLocaleString('th-TH', { maximumFractionDigits: 1 })}%`
const thaiMonth = (ym, year = '2-digit') =>
  new Date(`${ym}-01T00:00:00+07:00`).toLocaleDateString('th-TH', {
    month: 'short', year, timeZone: 'Asia/Bangkok',
  })
const thaiDate = (iso) =>
  new Date(`${iso}T00:00:00+07:00`).toLocaleDateString('th-TH', {
    day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok',
  })

const loadCsv = (url) =>
  new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (result) => {
        // ไฟล์ไม่มีอยู่จริง Vite จะส่ง index.html กลับมา → ไม่มีคอลัมน์ที่ต้องใช้
        if (!result.meta.fields?.includes('customer_id')) {
          reject(new Error(`อ่าน ${url} ไม่ได้ (ไม่พบคอลัมน์ customer_id) ตรวจว่าวางไฟล์ไว้ใน public/`))
        } else {
          resolve(result.data)
        }
      },
      error: reject,
    })
  })

// ---------- ชิ้นส่วน UI ----------
function Kpi({ label, value, note }) {
  return (
    <div className="rounded-xl border-t-4 border-[#006241] bg-white p-3 shadow-sm sm:p-5">
      <p className="text-xs text-stone-500 sm:text-sm">{label}</p>
      <p className="mt-1 text-lg font-bold text-[#1e3932] tabular-nums sm:mt-2 sm:text-2xl">{value}</p>
      {note && <p className="mt-1 text-xs text-stone-400">{note}</p>}
    </div>
  )
}

function ChartCard({ title, summary, height = 'h-64 sm:h-72', children }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <h3 className="font-semibold text-stone-800">{title}</h3>
      <p className="mt-1 mb-3 text-sm text-stone-600">{summary}</p>
      <div className={height}>
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  )
}

const axisTick = { fontSize: 12, fill: AXIS }
const tooltipProps = {
  cursor: { fill: '#f5f5f4' },
  itemStyle: { color: LABEL },
  labelStyle: { color: LABEL, fontWeight: 600 },
}

// ---------- ส่วนหลัก ----------
export default function CustomerSection({
  customersUrl = '/customers_clean.csv',
  salesUrl = '/sales.csv',
}) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([loadCsv(customersUrl), loadCsv(salesUrl)])
      .then(([customers, sales]) => setData({ customers, sales }))
      .catch((err) => setError(err.message))
  }, [customersUrl, salesUrl])

  const view = useMemo(() => {
    if (!data) return null
    const { customers, sales } = data
    return {
      kpi: customerKpis(customers, sales),
      signups: monthlySignups(customers).map((m) => ({ ...m, label: thaiMonth(m.month) })),
      ages: countBy(customers, 'age_group', AGE_ORDER),
      branches: countBy(customers, 'home_branch'),
      firstJoin: firstJoinByBranch(customers),
    }
  }, [data])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-red-700">ส่วนลูกค้า: {error}</p>
  if (!view) return <p className="p-4 text-stone-500">กำลังโหลดข้อมูลลูกค้า...</p>

  const { kpi, signups, ages, branches, firstJoin } = view

  // ---------- ข้อความสรุปเหนือกราฟ (คำนวณจากข้อมูลจริงทั้งหมด) ----------
  const fullMonths = signups.filter((m) => !m.partial)
  const lastFull = fullMonths.at(-1)
  const firstFull = fullMonths[0]
  const lastMonth = signups.at(-1)
  const signupSummary = lastFull && firstFull
    ? <>
        <b>{thaiMonth(lastFull.month)} มีสมาชิกใหม่ {num(lastFull.count)} คน</b>
        {' '}({lastFull.count >= firstFull.count ? 'มากกว่า' : 'น้อยกว่า'} {thaiMonth(firstFull.month)} {pct(Math.abs(lastFull.count / firstFull.count - 1))})
        {lastMonth?.partial && <> · {thaiMonth(lastMonth.month)} (แท่งสีอ่อน) มีข้อมูลแค่ {lastMonth.daysCovered}/{lastMonth.daysInMonth} วัน</>}
      </>
    : 'ไม่มีข้อมูล'

  const topAge = [...ages].sort((a, b) => b.count - a.count)[0]
  const minors = ages.find((a) => a.label === 'ต่ำกว่า 18')
  const ageSummary = topAge
    ? <>
        <b>กลุ่ม {topAge.label} ปี มากที่สุด {pct(topAge.share)}</b>
        {minors && <> · อายุต่ำกว่า 18 มี {num(minors.count)} คน (ข้อมูลผู้เยาว์ ต้องระวังเรื่อง PDPA)</>}
      </>
    : 'ไม่มีข้อมูล'

  const earliest = [...firstJoin.values()].sort()[0]
  const newest = [...firstJoin].sort(([, a], [, b]) => b.localeCompare(a))[0]
  const newestRow = branches.find((b) => b.label === newest?.[0])
  const branchSummary = branches.length
    ? <>
        <b>{branches[0].label} มีสมาชิกมากที่สุด {num(branches[0].count)} คน ({pct(branches[0].share)})</b>
        {newest && newest[1] > earliest && newestRow && (
          <> · {newest[0]} มี {num(newestRow.count)} คน เพราะเริ่มรับสมาชิก {thaiDate(newest[1])} ช้ากว่าสาขาอื่น</>
        )}
      </>
    : 'ไม่มีข้อมูล'

  return (
    <section className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#1e3932] sm:text-2xl">ลูกค้าสมาชิก</h2>
        <p className="text-sm text-stone-500">จาก customers_clean.csv เชื่อมกับยอดขายด้วย customer_id</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="สมาชิกทั้งหมด" value={num(kpi.memberCount)} note="คน" />
        <Kpi label="สมาชิกที่เคยซื้อ" value={num(kpi.activeCount)} note={`${pct(kpi.activeShare)} ของสมาชิก`} />
        <Kpi label="ยอดขายจากสมาชิก" value={pct(kpi.memberRevenueShare)} note="ของยอดขายทั้งหมด" />
        <Kpi label="ยอดซื้อต่อสมาชิก (ค่ากลาง)" value={baht(kpi.medianSpend)}
             note={`ค่าเฉลี่ย ${baht(kpi.meanSpend)} ถูกดึงด้วยคนซื้อมาก`} />
      </div>

      <ChartCard title="สมาชิกใหม่รายเดือน" summary={signupSummary}>
        <BarChart data={signups} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
          <Tooltip {...tooltipProps}
                   formatter={(v, _n, { payload }) => [
                     `${num(v)} คน${payload.partial ? ` (ข้อมูล ${payload.daysCovered}/${payload.daysInMonth} วัน)` : ''}`,
                     'สมาชิกใหม่',
                   ]} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {signups.map((m) => <Cell key={m.month} fill={m.partial ? PRIMARY_LIGHT : PRIMARY} />)}
</Bar>
        </BarChart>
      </ChartCard>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <ChartCard title="สมาชิกตามกลุ่มอายุ" summary={ageSummary}>
          <BarChart data={ages} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            {/* แกนแสดง "<18" ให้พอดีจอมือถือ ส่วน tooltip แสดงชื่อเต็ม */}
            <XAxis dataKey="label" interval={0} tickFormatter={(v) => (v === 'ต่ำกว่า 18' ? '<18' : v)}
                   tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
            <Tooltip {...tooltipProps}
                     formatter={(v, _n, { payload }) => [`${num(v)} คน (${pct(payload.share)})`, 'สมาชิก']} />
            <Bar dataKey="count" fill={PRIMARY} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="share" position="top" formatter={pct} style={{ fontSize: 11, fill: LABEL }} />
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard title="สมาชิกตามสาขาประจำ" summary={branchSummary}>
          <BarChart data={branches} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="label" width={84} tick={{ fontSize: 13, fill: LABEL }} tickLine={false} />
            <Tooltip {...tooltipProps}
                     formatter={(v, _n, { payload }) => [`${num(v)} คน (${pct(payload.share)})`, 'สมาชิก']} />
            <Bar dataKey="count" fill={PRIMARY} radius={[0, 4, 4, 0]} barSize={22} isAnimationActive={false}>
              <LabelList dataKey="count" position="right" formatter={num} style={{ fontSize: 12, fill: LABEL }} />
            </Bar>
          </BarChart>
        </ChartCard>
      </div>
    </section>
  )
}
