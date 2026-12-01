import { ArrowDownRight, ArrowUpRight, Calculator, Wallet } from "lucide-react";
import {
  formatReportCurrency,
  type ReportSummary,
} from "../utils/reportHelpers";

type ReportStatsProps = {
  summary: ReportSummary;
  currencyCode: string;
};

export default function ReportStats({
  summary,
  currencyCode,
}: ReportStatsProps) {
  const cards = [
    {
      label: "Total income",
      value: summary.totalIncome,
      icon: ArrowUpRight,
      valueClass: "text-emerald-400",
    },
    {
      label: "Total expenses",
      value: summary.totalExpenses,
      icon: ArrowDownRight,
      valueClass: "text-red-400",
    },
    {
      label: "Net profit",
      value: summary.netProfit,
      icon: Calculator,
      valueClass: summary.netProfit >= 0 ? "text-emerald-400" : "text-red-400",
    },
  ];

  const incomeRecordCount =
    summary.approvedPaymentCount + summary.manualIncomeCount;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-400">{card.label}</p>
              <div className="rounded-lg bg-zinc-800 p-2 text-zinc-400">
                <Icon size={17} />
              </div>
            </div>

            <p
              className={`mt-4 break-words text-2xl font-bold tracking-tight ${card.valueClass}`}
            >
              {formatReportCurrency(card.value, currencyCode)}
            </p>
          </div>
        );
      })}

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-400">Income records</p>
          <div className="rounded-lg bg-zinc-800 p-2 text-zinc-400">
            <Wallet size={17} />
          </div>
        </div>

        <p className="mt-4 text-2xl font-bold tracking-tight text-white">
          {incomeRecordCount.toLocaleString("en-PH")}
        </p>

        <p className="mt-1 text-xs text-zinc-500">
          {summary.approvedPaymentCount.toLocaleString("en-PH")} player payments
          {" · "}
          {summary.manualIncomeCount.toLocaleString("en-PH")} manual income
        </p>
      </div>
    </div>
  );
}
