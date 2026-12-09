import { useEffect, useRef, useState } from "react";
import { ExternalLink, FileImage, LoaderCircle, X } from "lucide-react";
import type {
  MembershipPayment,
  MembershipPaymentItem,
} from "../utils/membershipHelpers";
import { formatMoney } from "../utils/membershipHelpers";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

type PaymentHistoryProps = {
  payments: MembershipPayment[];
  currency: string;
  timezone: string;
  receiptUrls: Record<string, string>;
  openingReceipt: string | null;
  onOpenReceipt: (payment: MembershipPayment) => void;
};

function formatPaymentDate(value: string, timezone: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  try {
    return new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone || "UTC",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }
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

function getOfferTypeLabel(type: MembershipPayment["offer_type_snapshot"]) {
  switch (type) {
    case "membership":
      return "Membership";
    case "perk":
      return "Perk";
    case "product":
      return "Product";
    case "subscription":
      return "Subscription";
    default:
      return null;
  }
}

function getDurationLabel(
  type: MembershipPayment["offer_type_snapshot"],
  durationType: MembershipPayment["duration_type_snapshot"],
  durationValue: number | null,
) {
  if (type !== "membership" && type !== "subscription") {
    return null;
  }

  switch (durationType) {
    case "lifetime":
      return type === "membership" ? "Lifetime" : null;
    case "days":
      return durationValue
        ? `${durationValue} ${durationValue === 1 ? "day" : "days"}`
        : null;
    case "months":
      return durationValue
        ? `${durationValue} ${durationValue === 1 ? "month" : "months"}`
        : null;
    default:
      return null;
  }
}

function getPaymentOfferLabel(payment: MembershipPayment) {
  if (payment.offer_type_snapshot && payment.offer_name_snapshot) {
    return payment.offer_name_snapshot;
  }

  if (payment.months_purchased) {
    return `${payment.months_purchased} ${
      payment.months_purchased === 1 ? "month" : "months"
    } membership`;
  }

  return "Monthly membership payment";
}

function getItemBeneficiary(item: MembershipPaymentItem) {
  return (
    item.player_minecraft_username_snapshot?.trim() || "Player unavailable"
  );
}

function PaymentStatus({ status }: { status: MembershipPayment["status"] }) {
  return (
    <span
      className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${getStatusStyle(status)}`}
    >
      {status}
    </span>
  );
}

function ReceiptButton({
  payment,
  openingReceipt,
  onClick,
}: {
  payment: MembershipPayment;
  openingReceipt: string | null;
  onClick: (payment: MembershipPayment) => void;
}) {
  const isOpening = openingReceipt === payment.id;

  if (!payment.receipt_path) {
    return <span className="text-xs text-zinc-600">No receipt</span>;
  }

  return (
    <button
      type="button"
      disabled={isOpening}
      onClick={() => onClick(payment)}
      aria-label={`View receipt for ${getPaymentOfferLabel(payment)}`}
      className="inline-flex items-center gap-2 text-sm font-medium text-emerald-400 transition hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isOpening ? (
        <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
      ) : (
        <FileImage size={14} aria-hidden="true" />
      )}
      View receipt
    </button>
  );
}

function PaymentOfferList({
  payment,
  currency,
}: {
  payment: MembershipPayment;
  currency: string;
}) {
  const items = payment.items ?? [];

  if (items.length === 0) {
    const offerType = getOfferTypeLabel(payment.offer_type_snapshot);
    const duration = getDurationLabel(
      payment.offer_type_snapshot,
      payment.duration_type_snapshot,
      payment.duration_value_snapshot,
    );

    return (
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-zinc-100">
          {getPaymentOfferLabel(payment)}
        </p>

        {(offerType || duration) && (
          <p className="mt-1 text-xs text-zinc-500">
            {[offerType, duration].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      {items.map((item) => {
        const offerType = getOfferTypeLabel(item.offer_type_snapshot);
        const duration = getDurationLabel(
          item.offer_type_snapshot,
          item.duration_type_snapshot,
          item.duration_value_snapshot,
        );

        return (
          <div key={item.id} className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <p className="min-w-0 break-words text-sm font-medium text-zinc-100">
                {item.offer_name_snapshot}
              </p>
              <p className="shrink-0 text-sm font-medium text-zinc-200">
                {formatMoney(Number(item.total_price_snapshot), currency)}
              </p>
            </div>

            {(offerType || duration) && (
              <p className="mt-1 text-xs text-zinc-500">
                {[offerType, duration].filter(Boolean).join(" · ")}
              </p>
            )}

            <p className="mt-1 text-xs text-zinc-400">
              For: {getItemBeneficiary(item)}
            </p>

            {item.buyer_input_snapshot && (
              <p className="mt-1 break-words text-xs text-zinc-500">
                Customization: {item.buyer_input_snapshot}
              </p>
            )}

            {item.quantity_snapshot && item.quantity_snapshot > 1 && (
              <p className="mt-1 text-xs text-zinc-500">
                Quantity: {item.quantity_snapshot}
                {item.unit_label_snapshot ? ` ${item.unit_label_snapshot}` : ""}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PaymentDetails({
  payment,
  currency,
  timezone,
  openingReceipt,
  onReceiptClick,
}: {
  payment: MembershipPayment;
  currency: string;
  timezone: string;
  openingReceipt: string | null;
  onReceiptClick: (payment: MembershipPayment) => void;
}) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3">
      <div className="col-span-2 min-w-0">
        <p className="text-xs text-zinc-500">Offers and recipients</p>
        <div className="mt-2">
          <PaymentOfferList payment={payment} currency={currency} />
        </div>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Date</p>
        <p className="mt-1 text-sm text-zinc-300">
          {formatPaymentDate(payment.created_at, timezone)}
        </p>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Checkout total</p>
        <p className="mt-1 text-sm font-semibold text-zinc-100">
          {formatMoney(Number(payment.amount), currency)}
        </p>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Payment method</p>
        <p className="mt-1 text-sm text-zinc-300">{payment.payment_method}</p>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Status</p>
        <div className="mt-1">
          <PaymentStatus status={payment.status} />
        </div>
      </div>

      <div className="col-span-2">
        <p className="text-xs text-zinc-500">Receipt</p>
        <div className="mt-1">
          <ReceiptButton
            payment={payment}
            openingReceipt={openingReceipt}
            onClick={onReceiptClick}
          />
        </div>
      </div>
    </div>
  );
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

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  const selectedReceiptUrl = selectedReceiptId
    ? receiptUrls[selectedReceiptId]
    : null;

  useBodyScrollLock(Boolean(selectedReceiptUrl));

  useEffect(() => {
    if (!selectedReceiptUrl) return;

    previousActiveElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedReceiptId(null);
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;

      if (!dialog) return;

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      } else if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousActiveElementRef.current?.focus();
      previousActiveElementRef.current = null;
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
      <section aria-label="Payment records">
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Payment records
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                {payments.length}{" "}
                {payments.length === 1 ? "payment" : "payments"} submitted
              </p>
            </div>
          </div>

          <div className="divide-y divide-zinc-800 md:hidden">
            {payments.map((payment) => (
              <article key={payment.id} className="space-y-3 p-4">
                <PaymentDetails
                  payment={payment}
                  currency={currency}
                  timezone={timezone}
                  openingReceipt={openingReceipt}
                  onReceiptClick={handleReceiptClick}
                />
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption className="sr-only">
                Your submitted checkouts, including offers, recipients, dates,
                amounts, payment methods, review statuses, and receipts.
              </caption>

              <thead className="border-b border-zinc-800 bg-zinc-950/50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Offers and recipients
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Checkout total
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Method
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Receipt
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-800">
                {payments.map((payment) => (
                  <tr key={payment.id} className="text-zinc-300">
                    <td className="whitespace-nowrap px-5 py-4 text-zinc-400">
                      {formatPaymentDate(payment.created_at, timezone)}
                    </td>

                    <td className="max-w-[360px] px-5 py-4">
                      <PaymentOfferList payment={payment} currency={currency} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-zinc-100">
                      {formatMoney(Number(payment.amount), currency)}
                    </td>

                    <td className="px-5 py-4">{payment.payment_method}</td>

                    <td className="px-5 py-4">
                      <PaymentStatus status={payment.status} />
                    </td>

                    <td className="px-5 py-4">
                      <ReceiptButton
                        payment={payment}
                        openingReceipt={openingReceipt}
                        onClick={handleReceiptClick}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {payments.length === 0 && (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No payment records yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Your submitted payments will appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {selectedReceiptUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReceipt();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-receipt-title"
            aria-describedby="payment-receipt-description"
            tabIndex={-1}
            className="relative flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl outline-none"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-3 sm:px-5">
              <div>
                <h3
                  id="payment-receipt-title"
                  className="font-semibold text-white"
                >
                  Payment receipt
                </h3>
                <p
                  id="payment-receipt-description"
                  className="mt-0.5 text-xs text-zinc-500"
                >
                  Review your submitted receipt.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={selectedReceiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span className="hidden sm:inline">Open original</span>
                </a>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeReceipt}
                  aria-label="Close receipt"
                  className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                >
                  <X size={20} aria-hidden="true" />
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
