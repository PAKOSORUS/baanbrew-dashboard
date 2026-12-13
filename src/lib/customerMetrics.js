// =============================================================
// customerMetrics.js — คำนวณข้อมูลลูกค้าสมาชิกสำหรับ Dashboard
// customers: แถวจาก customers_clean.csv (ผลจาก Colab ขั้นที่ 7)
// sales:     แถวจาก sales.csv (= sales_clean.csv จาก Lab 2.1)
// ทุกค่าที่อ่านจาก CSV เป็น string จึงแปลงเป็นตัวเลขในนี้
// =============================================================

export const AGE_ORDER = ["ต่ำกว่า 18", "18-24", "25-34", "35-44", "45-54", "55+"]

const revenueOf = (row) => Number(row.qty) * Number(row.unit_price)

// ค่ากลาง (median): ใช้แทนค่าเฉลี่ยเมื่อข้อมูลเบ้ เช่น ยอดซื้อต่อคน
export function median(values) {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

// ยอดซื้อรวมต่อสมาชิก: Map(customer_id → ยอดรวม) นับเฉพาะแถวที่มี customer_id
export function spendByMember(sales) {
  const spend = new Map()
  for (const row of sales) {
    if (!row.customer_id) continue
    spend.set(row.customer_id, (spend.get(row.customer_id) ?? 0) + revenueOf(row))
  }
  return spend
}

// KPI ของสมาชิก
// - memberCount        จำนวนสมาชิกทั้งหมด
// - activeCount        สมาชิกที่มียอดซื้อใน sales อย่างน้อย 1 ครั้ง
// - memberRevenueShare ยอดขายจากสมาชิก ÷ ยอดขายทั้งหมด
// - medianSpend        ค่ากลางของยอดซื้อรวมต่อสมาชิก (เฉพาะคนที่เคยซื้อ)
// - meanSpend          ค่าเฉลี่ย (แสดงประกอบ เพื่อเห็นว่าข้อมูลเบ้)
export function customerKpis(customers, sales) {
  const spend = spendByMember(sales)
  const memberIds = new Set(customers.map((c) => c.customer_id))
  const activeSpend = [...spend].filter(([id]) => memberIds.has(id)).map(([, v]) => v)

  const totalRevenue = sales.reduce((sum, row) => sum + revenueOf(row), 0)
  const memberRevenue = activeSpend.reduce((sum, v) => sum + v, 0)

  return {
    memberCount: customers.length,
    activeCount: activeSpend.length,
    activeShare: customers.length ? activeSpend.length / customers.length : 0,
    memberRevenueShare: totalRevenue ? memberRevenue / totalRevenue : 0,
    medianSpend: median(activeSpend),
    meanSpend: activeSpend.length ? memberRevenue / activeSpend.length : 0,
  }
}

// สมาชิกใหม่รายเดือน จาก joined_date
// เดือนสุดท้ายอาจมีข้อมูลไม่ครบ → ดูจากวันที่สมัครล่าสุดในข้อมูล (cutoff)
// คืนค่า [{ month: '2025-04', count, daysCovered, daysInMonth, partial }]
export function monthlySignups(customers) {
  if (customers.length === 0) return []
  const counts = new Map()
  let cutoff = ''
  for (const c of customers) {
    const month = c.joined_date.slice(0, 7)
    counts.set(month, (counts.get(month) ?? 0) + 1)
    if (c.joined_date > cutoff) cutoff = c.joined_date
  }
  const cutoffMonth = cutoff.slice(0, 7)
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => {
      const [y, m] = month.split('-').map(Number)
      const daysInMonth = new Date(y, m, 0).getDate()
      const daysCovered = month === cutoffMonth ? Number(cutoff.slice(8, 10)) : daysInMonth
      return { month, count, daysCovered, daysInMonth, partial: daysCovered < daysInMonth }
    })
}

// นับสมาชิกตามคอลัมน์ key
// order: กำหนดลำดับเอง (เช่น AGE_ORDER) ถ้าไม่ให้ จะเรียงจากมากไปน้อย
export function countBy(customers, key, order) {
  const counts = new Map()
  for (const c of customers) counts.set(c[key], (counts.get(c[key]) ?? 0) + 1)
  const total = customers.length
  const rows = [...counts].map(([label, count]) => ({ label, count, share: total ? count / total : 0 }))
  if (order) {
    const rank = new Map(order.map((v, i) => [v, i]))
    return rows.sort((a, b) => (rank.get(a.label) ?? 99) - (rank.get(b.label) ?? 99))
  }
  return rows.sort((a, b) => b.count - a.count)
}

// วันที่สมัครคนแรกของแต่ละสาขา (ใช้อธิบายว่าทำไมสาขาที่เพิ่งเปิดมีสมาชิกน้อย)
export function firstJoinByBranch(customers) {
  const first = new Map()
  for (const c of customers) {
    const cur = first.get(c.home_branch)
    if (!cur || c.joined_date < cur) first.set(c.home_branch, c.joined_date)
  }
  return first
}
