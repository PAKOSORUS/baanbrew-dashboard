// Lab 2.2 · กราฟที่ซ่อมแล้ว (เทียบกับ BadCharts.jsx ซึ่งห้ามแก้)
// ทุกกราฟรับ props { rows, products } และใช้ฟังก์ชันคำนวณจาก ./lab2Metrics.js
// ข้อความสรุปเหนือกราฟคำนวณจากข้อมูลจริงทั้งหมด ไม่มีตัวเลขตายตัว
import { useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, LabelList,
} from "recharts";
import {
  revenueByProduct, monthlyRevenue, branchPerformance, weeklyRevenue, daysInMonth, thaiMonth,
} from "./lab2Metrics.js";

// ---------- สีและรูปแบบตัวเลข ----------
const PRIMARY = "#0F8B8D";       // สีหลักสีเดียวของทุกกราฟ
const PRIMARY_LIGHT = "#9FD3D4"; // สีเดียวกันแต่อ่อน ใช้กับ "ข้อมูลไม่ครบ" (มีป้ายข้อความกำกับด้วย)
const GRID = "#e5e7eb";
const AXIS = "#6b7280";
const TEXT = "#374151";

const baht = (v) => `฿${Math.round(v).toLocaleString("th-TH")}`;
const bahtShort = (v) => {
  const short = (n) => n.toLocaleString("th-TH", { maximumFractionDigits: 1 });
  if (Math.abs(v) >= 1_000_000) return `฿${short(v / 1_000_000)}M`;
  if (Math.abs(v) >= 1_000) return `฿${short(v / 1_000)}K`;
  return baht(v);
};
const pct = (v) => `${(v * 100).toLocaleString("th-TH", { maximumFractionDigits: 1 })}%`;
const thaiDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });

const axisTick = { fontSize: 12, fill: AXIS };
const tooltipStyle = { itemStyle: { color: TEXT }, labelStyle: { color: TEXT, fontWeight: 600 } };

/** กรอบร่วม: ข้อความสรุป 1 บรรทัด + พื้นที่กราฟที่เหลือ */
function ChartFrame({ summary, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
      <p style={{ margin: "0 0 8px", fontSize: 14, color: TEXT, lineHeight: 1.4 }}>{summary}</p>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  );
}

// =============================================================
// กราฟ 1: Top 10 เมนูตามยอดขาย (แท่งแนวนอน) แทน pie 40 ชิ้น
// =============================================================
const TOP_N = 10;

export function FixedChart1({ rows, products }) {
  const all = useMemo(() => revenueByProduct(rows, products), [rows, products]);
  const top = all.slice(0, TOP_N);
  const topShare = top.reduce((s, d) => s + d.share, 0);

  const summary = all.length ? (
    <>
      <b>{TOP_N} เมนูขายดีทำยอด {pct(topShare)}</b> จากทั้งหมด {all.length} เมนู ·
      อันดับ 1 คือ {top[0].name} {baht(top[0].revenue)} ({pct(top[0].share)})
    </>
  ) : "ไม่มีข้อมูล";

  return (
    <ChartFrame summary={summary}>
      <BarChart data={top} layout="vertical" margin={{ top: 0, right: 110, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tickFormatter={bahtShort} tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12, fill: TEXT }} tickLine={false} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "#f3f4f6" }}
                 formatter={(v, _n, { payload }) => [`${baht(v)} (${pct(payload.share)})`, "ยอดขาย"]} />
        <Bar dataKey="revenue" fill={PRIMARY} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          <LabelList dataKey="revenue" position="right" formatter={baht} style={{ fontSize: 12, fill: TEXT }} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// =============================================================
// กราฟ 2: ยอดขายแยกสาขา แกนเริ่มที่ 0 สีเดียว เรียงมากไปน้อย
// =============================================================
export function FixedChart2({ rows }) {
  const data = useMemo(
    () => branchPerformance(rows).sort((a, b) => b.revenue - a.revenue),
    [rows]
  );
  const total = data.reduce((s, d) => s + d.revenue, 0);
  const first = data[0];

  // ไม่เทียบกับสาขาท้ายสุด เพราะสาขาเปิดไม่พร้อมกัน (ดูกราฟ 5) จึงบอกเป็นสัดส่วนของยอดรวมแทน
  const summary = data.length ? (
    <>
      <b>{first.branch} ขายได้มากที่สุด {baht(first.revenue)}</b> ·
      คิดเป็น {pct(first.revenue / total)} ของยอดรวม {data.length} สาขา ({baht(total)})
    </>
  ) : "ไม่มีข้อมูล";

  return (
    <ChartFrame summary={summary}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 110, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" domain={[0, "auto"]} tickFormatter={bahtShort} tick={axisTick}
               tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="branch" width={100} tick={{ fontSize: 13, fill: TEXT }} tickLine={false} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "#f3f4f6" }} formatter={(v) => [baht(v), "ยอดขายรวม"]} />
        <Bar dataKey="revenue" fill={PRIMARY} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          <LabelList dataKey="revenue" position="right" formatter={baht} style={{ fontSize: 12, fill: TEXT }} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// =============================================================
// กราฟ 3: ยอดขายรายสัปดาห์ (เฉพาะสัปดาห์ที่ครบ 7 วัน) แทนรายวัน 538 จุด
// =============================================================
const COMPARE_WEEKS = 4;

export function FixedChart3({ rows }) {
  const data = useMemo(() => weeklyRevenue(rows), [rows]);

  let summary = "ข้อมูลยังไม่พอเทียบ";
  if (data.length >= COMPARE_WEEKS * 2) {
    const avg = (arr) => arr.reduce((s, w) => s + w.revenue, 0) / arr.length;
    const firstAvg = avg(data.slice(0, COMPARE_WEEKS));
    const lastAvg = avg(data.slice(-COMPARE_WEEKS));
    const change = lastAvg / firstAvg - 1;
    summary = (
      <>
        <b>{COMPARE_WEEKS} สัปดาห์ล่าสุดเฉลี่ย {baht(lastAvg)}/สัปดาห์</b> ·
        {change >= 0 ? " สูงกว่า" : " ต่ำกว่า"} {COMPARE_WEEKS} สัปดาห์แรก {pct(Math.abs(change))}
        {" "}(นับเฉพาะ {data.length} สัปดาห์ที่มีข้อมูลครบ 7 วัน)
      </>
    );
  }

  return (
    <ChartFrame summary={summary}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="week" tickFormatter={thaiDate} tick={axisTick} tickLine={false}
               axisLine={{ stroke: GRID }} minTickGap={40} />
        <YAxis domain={[0, "auto"]} tickFormatter={bahtShort} tick={axisTick} tickLine={false}
               axisLine={false} width={60} />
        <Tooltip {...tooltipStyle} labelFormatter={(w) => `สัปดาห์เริ่ม ${thaiDate(w)}`}
                 formatter={(v) => [baht(v), "ยอดขาย"]} />
        <Line dataKey="revenue" stroke={PRIMARY} strokeWidth={2} dot={false}
              activeDot={{ r: 4 }} isAnimationActive={false} />
      </LineChart>
    </ChartFrame>
  );
}

// =============================================================
// กราฟ 4: ยอดขายเฉลี่ยต่อวันรายเดือน + บอกเดือนที่ข้อมูลไม่ครบ
// =============================================================
export function FixedChart4({ rows }) {
  const data = useMemo(
    () => monthlyRevenue(rows).map((m) => {
      const calendarDays = daysInMonth(m.month);
      return { ...m, calendarDays, partial: m.days < calendarDays, label: thaiMonth(m.month) };
    }),
    [rows]
  );

  let summary = "ไม่มีข้อมูล";
  if (data.length >= 2) {
    const last = data[data.length - 1];
    const prev = data[data.length - 2];
    const change = last.perDay / prev.perDay - 1;
    summary = last.partial ? (
      <>
        <b>{last.label} มีข้อมูลแค่ {last.days}/{last.calendarDays} วัน</b> ยอดรวมจึงต่ำ แต่เฉลี่ย {baht(last.perDay)}/วัน
        {change >= 0 ? " สูงกว่า " : " ต่ำกว่า "}{prev.label} {pct(Math.abs(change))}
      </>
    ) : (
      <>
        <b>{last.label} เฉลี่ย {baht(last.perDay)}/วัน</b>
        {change >= 0 ? " สูงกว่า " : " ต่ำกว่า "}{prev.label} {pct(Math.abs(change))}
      </>
    );
  }

  return (
    <ChartFrame summary={summary}>
      <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: AXIS }} tickLine={false}
               axisLine={{ stroke: GRID }} interval="preserveStartEnd" />
        <YAxis domain={[0, "auto"]} tickFormatter={bahtShort} tick={axisTick} tickLine={false}
               axisLine={false} width={60} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "#f3f4f6" }}
                 formatter={(v, _n, { payload }) => [
                   `${baht(v)}/วัน (รวม ${baht(payload.revenue)}, ${payload.days}/${payload.calendarDays} วัน)`,
                   "เฉลี่ยต่อวัน",
                 ]} />
        <Bar dataKey="perDay" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((d) => <Cell key={d.month} fill={d.partial ? PRIMARY_LIGHT : PRIMARY} />)}
          <LabelList dataKey="perDay"
                     content={({ x, y, width, index }) => data[index]?.partial ? (
                       <text x={x + width / 2} y={y - 8} textAnchor="middle" fill={TEXT} fontSize={11}>
                         {data[index].days}/{data[index].calendarDays} วัน
                       </text>
                     ) : null} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

// =============================================================
// กราฟ 5: จัดอันดับสาขาด้วยยอดเฉลี่ยต่อวันที่เปิดขาย (ยุติธรรมกับสาขาที่เพิ่งเปิด)
// =============================================================
export function FixedChart5({ rows }) {
  const data = useMemo(
    () => branchPerformance(rows)
      .sort((a, b) => b.perDay - a.perDay)
      .map((b) => ({ ...b, label: `${b.branch} (${b.days.toLocaleString("th-TH")} วัน)` })),
    [rows]
  );

  let summary = "ไม่มีข้อมูล";
  if (data.length > 1) {
    const maxDays = Math.max(...data.map((d) => d.days));
    const newest = data.reduce((a, b) => (b.days < a.days ? b : a));
    const totalRank = [...data].sort((a, b) => b.revenue - a.revenue).indexOf(newest) + 1;
    const perDayRank = data.indexOf(newest) + 1;
    summary = newest.days < maxDays ? (
      <>
        <b>{newest.branch} เปิดขายแค่ {newest.days.toLocaleString("th-TH")} วัน</b> (สาขาอื่นสูงสุด {maxDays.toLocaleString("th-TH")} วัน) ·
        ยอดรวมอยู่อันดับ {totalRank} แต่ยอดต่อวัน {baht(newest.perDay)} อยู่อันดับ {perDayRank} จาก {data.length}
      </>
    ) : (
      <><b>{data[0].branch} ขายเฉลี่ยต่อวันสูงสุด {baht(data[0].perDay)}</b> · ทุกสาขาเปิดครบ {maxDays} วัน</>
    );
  }

  return (
    <ChartFrame summary={summary}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 110, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" domain={[0, "auto"]} tickFormatter={bahtShort} tick={axisTick}
               tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="label" width={175} tick={{ fontSize: 12, fill: TEXT }} tickLine={false} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "#f3f4f6" }}
                 formatter={(v, _n, { payload }) => [
                   `${baht(v)}/วัน (รวม ${baht(payload.revenue)} ใน ${payload.days} วัน)`,
                   "เฉลี่ยต่อวัน",
                 ]} />
        <Bar dataKey="perDay" fill={PRIMARY} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          <LabelList dataKey="perDay" position="right" formatter={(v) => `${baht(v)}/วัน`}
                     style={{ fontSize: 12, fill: TEXT }} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}
