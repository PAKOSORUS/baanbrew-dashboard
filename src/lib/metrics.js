// =============================================================
// metrics.js — logic คำนวณทั้งหมดของ Dashboard (ไม่มีโค้ด UI ในไฟล์นี้)
// 1 แถวใน CSV = 1 รายการสินค้า, บิลเดียว (order_id เดียวกัน) มีได้หลายแถว
// =============================================================

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000 // +07:00

// ---------- เตรียมข้อมูล ----------

// แปลงแถวดิบจาก PapaParse (ทุกค่าเป็น string) ให้เป็นชนิดที่ถูกต้อง
// และตัดแถวที่ข้อมูลไม่ครบหรือผิดรูปแบบทิ้ง
export function cleanRows(rawRows) {
  return rawRows
    .map((r) => ({
      orderId: String(r.order_id ?? '').trim(),
      datetime: new Date(String(r.datetime ?? '').trim()),
      branch: String(r.branch ?? '').trim(),
      productId: String(r.product_id ?? '').trim(),
      qty: Number(r.qty),
      unitPrice: Number(String(r.unit_price ?? '').replace(/,/g, '')),
      customerId: String(r.customer_id ?? '').trim(), // ว่าง = ลูกค้าทั่วไป
      paymentMethod: String(r.payment_method ?? '').trim(),
      channel: String(r.channel ?? '').trim(),
    }))
    .filter(
      (r) =>
        r.orderId &&
        !Number.isNaN(r.datetime.getTime()) &&
        Number.isFinite(r.qty) &&
        Number.isFinite(r.unitPrice),
    )
}

// ยอดขายของ 1 แถว = qty × unit_price
export function lineTotal(row) {
  return row.qty * row.unitPrice
}

// แปลงเวลาเป็นวันที่ตามเวลาไทย รูปแบบ "YYYY-MM-DD"
// (บวก 7 ชม. แล้วอ่านแบบ UTC จึงได้วันที่ไทยเสมอ ไม่ว่าเครื่องผู้ใช้ตั้ง timezone อะไร)
export function toThaiDateKey(date) {
  return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10)
}

// ---------- KPI ----------

// ยอดขายรวม = ผลรวมของ qty × unit_price ทุกแถว
export function totalSales(rows) {
  return rows.reduce((sum, r) => sum + lineTotal(r), 0)
}

// จำนวนบิล = จำนวน order_id ที่ไม่ซ้ำกัน (ไม่ใช่จำนวนแถว)
export function countOrders(rows) {
  return new Set(rows.map((r) => r.orderId)).size
}

// ยอดเฉลี่ยต่อบิล = ยอดขายรวม ÷ จำนวนบิล (ถ้าไม่มีบิลให้เป็น 0)
export function averageOrderValue(rows) {
  const orders = countOrders(rows)
  return orders === 0 ? 0 : totalSales(rows) / orders
}

// ลูกค้าสมาชิกไม่ซ้ำ = จำนวน customer_id ที่ไม่ว่างและไม่ซ้ำกัน
export function uniqueMembers(rows) {
  return new Set(rows.map((r) => r.customerId).filter(Boolean)).size
}

// ---------- ข้อมูลสำหรับกราฟ ----------

// ยอดขายรายวัน: รวมยอดตามวันที่ (เวลาไทย) แล้วเรียงจากวันเก่าไปใหม่
// คืนค่า [{ date: '2025-04-01', sales: 12345 }, ...]
export function dailySales(rows) {
  const byDate = new Map()
  for (const r of rows) {
    const key = toThaiDateKey(r.datetime)
    byDate.set(key, (byDate.get(key) ?? 0) + lineTotal(r))
  }
  return [...byDate]
    .map(([date, sales]) => ({ date, sales }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

// ค่าเฉลี่ยเคลื่อนที่ (Moving Average) ย้อนหลัง N วัน
// แต่ละวัน = ผลรวมยอดขาย N วันล่าสุด (รวมวันนั้น) ÷ N
// ช่วง N-1 วันแรกข้อมูลยังไม่ครบ N วัน จึงให้เป็น null (กราฟจะไม่วาดช่วงนั้น)
// ใช้ "ผลรวมแบบเลื่อน": บวกวันใหม่เข้า ลบวันที่หลุดหน้าต่างออก จึงไม่ต้องบวกใหม่ทุกรอบ
// หมายเหตุ: ฟังก์ชันนี้นับตามลำดับแถว จึงต้องส่งข้อมูลที่มีครบทุกวันเข้ามา (ดู fillMissingDays)
export function movingAverage(daily, days = 7) {
  let windowSum = 0
  return daily.map((d, i) => {
    windowSum += d.sales
    if (i >= days) windowSum -= daily[i - days].sales
    return { ...d, avg: i >= days - 1 ? windowSum / days : null }
  })
}

// เติมวันที่ไม่มียอดขาย (เช่น ร้านปิด) ให้เป็น 0
// ไม่อย่างนั้น "7 แถวล่าสุด" อาจกินเวลามากกว่า 7 วันจริง ค่าเฉลี่ยจะเพี้ยน
export function fillMissingDays(daily) {
  if (daily.length === 0) return []
  const salesByDate = new Map(daily.map((d) => [d.date, d.sales]))
  const result = []
  const day = new Date(`${daily[0].date}T00:00:00Z`)
  const last = new Date(`${daily.at(-1).date}T00:00:00Z`)
  while (day <= last) {
    const key = day.toISOString().slice(0, 10)
    result.push({ date: key, sales: salesByDate.get(key) ?? 0 })
    day.setUTCDate(day.getUTCDate() + 1)
  }
  return result
}

// ยอดขายแยกสาขา: รวมยอดตาม branch แล้วเรียงจากมากไปน้อย
// คืนค่า [{ branch: 'สาขา...', sales: 12345 }, ...]
export function salesByBranch(rows) {
  const byBranch = new Map()
  for (const r of rows) {
    const key = r.branch || 'ไม่ระบุสาขา'
    byBranch.set(key, (byBranch.get(key) ?? 0) + lineTotal(r))
  }
  return [...byBranch]
    .map(([branch, sales]) => ({ branch, sales }))
    .sort((a, b) => b.sales - a.sales)
}

// รวมทุกค่าที่ Dashboard ต้องใช้ไว้ในฟังก์ชันเดียว
export function buildDashboard(rows) {
  return {
    totalSales: totalSales(rows),
    orderCount: countOrders(rows),
    averageOrderValue: averageOrderValue(rows),
    memberCount: uniqueMembers(rows),
    daily: movingAverage(fillMissingDays(dailySales(rows)), 7),
    branches: salesByBranch(rows),
  }
}

// ---------- จัดรูปแบบตัวเลข ----------

// ตัวเลขมีจุลภาค เช่น 1234 → "1,234"
export function formatNumber(value, decimals = 0) {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

// เงินบาท เช่น 1234.5 → "฿1,234.50"
export function formatBaht(value, decimals = 2) {
  return `฿${formatNumber(value, decimals)}`
}

// เงินบาทแบบย่อสำหรับแกนกราฟ เช่น 12500 → "฿12.5K", 1050000 → "฿1.05M"
export function formatBahtShort(value) {
  const short = (n) => n.toLocaleString('th-TH', { maximumFractionDigits: 2 })
  if (Math.abs(value) >= 1_000_000) return `฿${short(value / 1_000_000)}M`
  if (Math.abs(value) >= 1_000) return `฿${short(value / 1_000)}K`
  return `฿${short(value)}`
}

// วันที่แบบไทย (ปี พ.ศ.)
// year: 'none' → "1 เม.ย." | 'short' → "1 เม.ย. 68" | 'full' → "1 เม.ย. 2568"
export function formatThaiDate(dateKey, year = 'none') {
  const yearOption = { short: '2-digit', full: 'numeric' }[year]
  return new Date(`${dateKey}T00:00:00+07:00`).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    ...(yearOption && { year: yearOption }),
    timeZone: 'Asia/Bangkok',
  })
}
