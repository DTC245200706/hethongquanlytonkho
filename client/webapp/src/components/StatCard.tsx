interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
  subtitle?: string;
}

export default function StatCard({ title, value, icon, color = 'bg-indigo-500', subtitle }: StatCardProps) {
  return (
    <div className="group flex min-h-[118px] items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_18px_rgba(30,41,59,.035)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(30,41,59,.08)]">
      <div className={`${color} flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-white shadow-sm`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-slate-400">{title}</p>
        <p className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172033]">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}
