function KpiCard({ label, value, note }) {
  return (
    <div className="rounded-xl border-t-4 border-brew-green bg-white p-3 shadow-sm sm:p-5">
      <p className="text-xs text-stone-500 sm:text-sm">{label}</p>
      <p className="mt-1 text-lg font-bold sm:mt-2 sm:text-2xl text-brew-house tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-stone-400">{note}</p>}
    </div>
  )
}

export default KpiCard
