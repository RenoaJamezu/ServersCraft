import { useParams } from "react-router-dom";
import { AlertCircle, LoaderCircle } from "lucide-react";
import MembershipDetails from "./components/MembershipDetails";
import MembershipOverview from "./components/MembershipOverview";
import PaymentForm from "./components/PaymentForm";
import PaymentHistory from "./components/PaymentHistory";
import { useMembership } from "./hooks/useMembership";
import { getTodayInTimezone } from "./utils/membershipHelpers";

export default function MembershipPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    loading,
    error,
    months,
    setMonths,
    paymentMethod,
    setPaymentMethod,
    description,
    setDescription,
    receipt,
    receiptError,
    submitting,
    submitError,
    submitSuccess,
    receiptUrls,
    openingReceipt,
    handleReceiptChange,
    handleSubmitPayment,
    handleOpenReceipt,
  } = useMembership(serverId);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoaderCircle size={28} className="animate-spin text-emerald-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">
        <AlertCircle size={19} className="mt-0.5 shrink-0" />
        {error}
      </div>
    );
  }

  if (!player || !server) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center mx-4 my-4 sm:mx-6 lg:mx-8">
        <h2 className="text-lg font-semibold text-white">
          Membership unavailable
        </h2>
        <p className="mt-2 text-sm text-zinc-500">
          You do not have a player membership for this server.
        </p>
      </div>
    );
  }

  const today = getTodayInTimezone(server.timezone);
  const hasPendingPayment = payments.some(
    (payment) => payment.status === "pending",
  );

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-7">
        <p className="text-sm font-medium text-emerald-400">{server.name}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Membership
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Manage your membership, submit payments, and check your payment
          history.
        </p>
      </div>

      <MembershipOverview player={player} server={server} today={today} />

      <MembershipDetails
        player={player}
        timezone={server.timezone}
        today={today}
      />

      <PaymentForm
        player={player}
        server={server}
        hasPendingPayment={hasPendingPayment}
        months={months}
        onMonthsChange={setMonths}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        description={description}
        onDescriptionChange={setDescription}
        receipt={receipt}
        receiptError={receiptError}
        onReceiptChange={handleReceiptChange}
        submitting={submitting}
        submitError={submitError}
        submitSuccess={submitSuccess}
        onSubmit={handleSubmitPayment}
      />

      <PaymentHistory
        payments={payments}
        currency={server.currency_code}
        timezone={server.timezone}
        receiptUrls={receiptUrls}
        openingReceipt={openingReceipt}
        onOpenReceipt={handleOpenReceipt}
      />
    </div>
  );
}
