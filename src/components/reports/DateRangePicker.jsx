import { Calendar } from 'lucide-react';

export default function DateRangePicker({ startDate, endDate, onStartChange, onEndChange }) {
  return (
    <div className="flex items-center gap-2">
      <Calendar size={16} className="text-text-muted" />
      <input
        type="date"
        value={startDate}
        onChange={(e) => onStartChange(e.target.value)}
        className="px-2.5 py-1.5 text-[13px] border border-border rounded-md bg-white focus:outline-none focus:border-charcoal-lighter"
      />
      <span className="text-text-muted text-[13px]">→</span>
      <input
        type="date"
        value={endDate}
        onChange={(e) => onEndChange(e.target.value)}
        className="px-2.5 py-1.5 text-[13px] border border-border rounded-md bg-white focus:outline-none focus:border-charcoal-lighter"
      />
    </div>
  );
}
