import type { ReportPeriod } from "../utils/reportHelpers";

type ReportPeriodFilterProps = {
  period: ReportPeriod;
  onChange: (period: ReportPeriod) => void;
};

const periods: { value: ReportPeriod; label: string }[] = [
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
    <div className="w-full sm:w-48">
      <label htmlFor="report-period" className="sr-only">
        Report date range
      </label>

      <select
        id="report-period"
        value={period}
        onChange={(event) => onChange(event.target.value as ReportPeriod)}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-sm text-zinc-200 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
      >
        {periods.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
