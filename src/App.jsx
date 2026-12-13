import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import KpiCard from './components/KpiCard'
import DailySalesChart from './components/DailySalesChart'
import BranchSalesChart from './components/BranchSalesChart'
import CustomerSection from './components/CustomerSection'
import { buildDashboard, cleanRows, formatBaht, formatNumber } from './lib/metrics'

function App() {
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')

  // โหลด public/sales.csv ครั้งเดียวตอนเปิดหน้า
  useEffect(() => {
    Papa.parse('/sales.csv', {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (result) => {
        const rows = cleanRows(result.data)
        if (rows.length === 0) {
          setError(
            `อ่านได้ ${result.data.length} แถว แต่ใช้ได้ 0 แถว | หัวคอลัมน์ที่เจอ: ${result.meta.fields?.join(', ')}`,
          )
          return
        }
        setDashboard(buildDashboard(rows))
      },
      error: (err) => setError(err.message),
    })
  }, [])

  if (error) {
    return <p className="p-8 text-red-700">โหลดไฟล์ไม่สำเร็จ: {error}</p>
  }
  if (!dashboard) {
    return <p className="min-h-screen bg-brew-cream p-8 text-stone-500">กำลังโหลดข้อมูล...</p>
  }

  return (
    <div className="min-h-screen bg-brew-cream">
      <header className="bg-brew-house">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <span className="h-8 w-1 rounded-full bg-brew-gold" aria-hidden="true" />
          <h1 className="text-xl font-bold text-white sm:text-2xl">บ้านบรู Dashboard</h1>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:space-y-6 sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <KpiCard label="ยอดขายรวม" value={formatBaht(dashboard.totalSales)} />
          <KpiCard label="จำนวนบิล" value={formatNumber(dashboard.orderCount)} note="นับ order_id ไม่ซ้ำ" />
          <KpiCard label="ยอดเฉลี่ยต่อบิล" value={formatBaht(dashboard.averageOrderValue)} />
          <KpiCard label="ลูกค้าสมาชิก (ไม่ซ้ำ)" value={formatNumber(dashboard.memberCount)} note="ไม่นับลูกค้าทั่วไป" />
        </div>

        <DailySalesChart data={dashboard.daily} />
        <BranchSalesChart data={dashboard.branches} />

        {/* ส่วนข้อมูลลูกค้าสมาชิก (การบ้านที่ 2) · โหลด customers_clean.csv เอง */}
        <CustomerSection />
      </main>
    </div>
  )
}

export default App
