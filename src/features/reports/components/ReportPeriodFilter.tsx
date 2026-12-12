
import type { ReportPeriod } from "../utils/reportHelpers";

type ReportPeriodFilterProps = {
  period: ReportPeriod;
  onChange: (period: ReportPeriod) => void;
};

const PERIOD_OPTIONS: { value: ReportPeriod; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_year", label: "This year" },
  { value: "all_time", label: "All time" },
];

export default function ReportPeriodFilter({
  period,
  onChange,
}: ReportPeriodFilterProps) {
  return (
    <div className="w-full min-w-0 sm:w-48 sm:shrink-0">
      <label htmlFor="report-period" className="sr-only">
        Report date range
      </label>

      <select
        id="report-period"
        value={period}
        onChange={(event) => onChange(event.target.value as ReportPeriod)}
        className="w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-sm text-zinc-200 outline-none transition hover:border-zinc-700 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 focus-visible:ring-2 focus-visible:ring-emerald-400/30"
      >
        {PERIOD_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
