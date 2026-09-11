import { formatTLFull } from '../../utils/formatCurrency';

export default function MetricCard({ title, amount, subtitle, variant = 'default', children }) {
  const variants = {
    orange: {
      bg: 'bg-pos-orange',
      text: 'text-white',
      subtitleColor: 'text-orange-100',
    },
    green: {
      bg: 'bg-pos-green',
      text: 'text-white',
      subtitleColor: 'text-green-100',
    },
    default: {
      bg: 'bg-white border border-border',
      text: 'text-text-primary',
      subtitleColor: 'text-text-muted',
    },
  };

  const v = variants[variant] || variants.default;

  return (
    <div className={`rounded-xl p-4 ${v.bg}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className={`text-[24px] font-extrabold tabular-nums leading-tight ${v.text}`}>
            {formatTLFull(amount)}
          </div>
          <div className={`text-[13px] font-semibold mt-1 ${v.text}`}>
            {title}
          </div>
          {subtitle && (
            <div className={`text-[11px] mt-0.5 ${v.subtitleColor}`}>
              {subtitle}
            </div>
          )}
        </div>
        {children && (
          <div className="text-right">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
