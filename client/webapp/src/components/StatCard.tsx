interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
  subtitle?: string;
}

export default function StatCard({ title, value, icon, color = 'bg-primary-container text-primary', subtitle }: StatCardProps) {
  return (
    <div className="group flex min-h-[120px] items-start gap-5 rounded-2xl bg-surface p-5 shadow-m3-1 transition-all hover:shadow-m3-2">
      <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full ${color}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="m3-label-medium text-on-surface-variant">{title}</p>
        <p className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-on-surface">{value}</p>
        {subtitle && <p className="m3-body-small text-on-surface-variant mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
