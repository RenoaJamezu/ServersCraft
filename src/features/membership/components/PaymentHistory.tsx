import { useEffect, useState } from "react";
import { ExternalLink, FileImage, LoaderCircle, X } from "lucide-react";
import type { MembershipPayment } from "../utils/membershipHelpers";
import { formatMoney } from "../utils/membershipHelpers";

type PaymentHistoryProps = {
  payments: MembershipPayment[];
  currency: string;
  timezone: string;
  receiptUrls: Record<string, string>;
  openingReceipt: string | null;
  onOpenReceipt: (payment: MembershipPayment) => void;
};

function formatPaymentDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

function getStatusStyle(status: MembershipPayment["status"]) {
  switch (status) {
    case "approved":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-400";
    case "pending":
      return "border-amber-400/20 bg-amber-400/10 text-amber-400";
    case "rejected":
      return "border-red-400/20 bg-red-400/10 text-red-400";
    default:
      return "border-zinc-700 bg-zinc-800 text-zinc-300";
  }
}

export default function PaymentHistory({
  payments,
  currency,
  timezone,
  receiptUrls,
  openingReceipt,
  onOpenReceipt,
}: PaymentHistoryProps) {
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(
    null,
  );

  const selectedReceiptUrl = selectedReceiptId
    ? receiptUrls[selectedReceiptId]
    : null;

  useEffect(() => {
    if (!selectedReceiptUrl) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedReceiptId(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [selectedReceiptUrl]);

  const handleReceiptClick = (payment: MembershipPayment) => {
    if (receiptUrls[payment.id]) {
      setSelectedReceiptId(payment.id);
      return;
    }

    setSelectedReceiptId(payment.id);
    onOpenReceipt(payment);
  };

  const closeReceipt = () => {
    setSelectedReceiptId(null);
  };

  return (
    <>
      <section className="mt-8">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Payment history</h2>
          <p className="mt-1 text-sm text-zinc-500">
            View your submitted membership payments and their review status.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
          {payments.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <FileImage size={28} className="mx-auto text-zinc-600" />
              <p className="mt-3 text-sm font-medium text-zinc-300">
                No payments yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Your submitted payments will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950/50 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Date</th>
                    <th className="px-5 py-4 font-medium">Amount</th>
                    <th className="px-5 py-4 font-medium">Method</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Receipt</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-800">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="text-zinc-300">
                      <td className="whitespace-nowrap px-5 py-4 text-zinc-400">
                        {formatPaymentDate(payment.created_at, timezone)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-white">
                        {formatMoney(Number(payment.amount), currency)}
                      </td>

                      <td className="px-5 py-4">{payment.payment_method}</td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${getStatusStyle(payment.status)}`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {payment.receipt_path ? (
                          <button
                            type="button"
                            disabled={openingReceipt === payment.id}
                            onClick={() => handleReceiptClick(payment)}
                            className="inline-flex items-center gap-2 text-emerald-400 transition hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {openingReceipt === payment.id ? (
                              <LoaderCircle
                                size={15}
                                className="animate-spin"
                              />
                            ) : (
                              <FileImage size={15} />
                            )}
                            View receipt
                          </button>
                        ) : (
                          <span className="text-zinc-600">Not available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {selectedReceiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
          onClick={closeReceipt}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Payment receipt"
            className="relative flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-3 sm:px-5">
              <div>
                <h3 className="font-semibold text-white">Payment receipt</h3>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Review your submitted receipt.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                >
                  <ExternalLink size={14} />
                  <span className="hidden sm:inline">Open original</span>
                </a>

                <button
                  type="button"
                  onClick={closeReceipt}
                  aria-label="Close receipt"
                  className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-black/40 p-2 sm:p-5">
              <img
                src={selectedReceiptUrl}
                alt="Submitted payment receipt"
                className="max-h-[calc(95vh-100px)] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
