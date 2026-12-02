import { CircleAlert, ClipboardList, LoaderCircle, X } from "lucide-react";
import type { JoinRequest, StatusFilter } from "../utils/joinRequestHelpers";
import JoinRequestCard from "./JoinRequestCard";
import JoinRequestFilters from "./JoinRequestFilters";

type PendingAction = {
  request: JoinRequest;
  action: "approve" | "reject";
};

type JoinRequestListProps = {
  requests: JoinRequest[];
  filteredRequests: JoinRequest[];
  processingId: string | null;
  actionError: string;
  actionSuccess: string;
  pendingAction: PendingAction | null;
  rejectionReason: string;
  onRejectionReasonChange: (value: string) => void;
  onCancelConfirmation: () => void;
  onAction: (request: JoinRequest, action: "approve" | "reject") => void;
  onOpenConfirmation: (
    request: JoinRequest,
    action: "approve" | "reject",
  ) => void;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
};

export default function JoinRequestList({
  requests,
  filteredRequests,
  processingId,
  actionError,
  actionSuccess,
  pendingAction,
  rejectionReason,
  onRejectionReasonChange,
  onCancelConfirmation,
  onAction,
  onOpenConfirmation,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: JoinRequestListProps) {
  const isProcessing = processingId !== null;
  const isRejecting = pendingAction?.action === "reject";
  const reasonLength = rejectionReason.trim().length;

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
      <JoinRequestFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
      />

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <p>{actionError}</p>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2 border-b border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400"
        >
          <ClipboardList size={17} className="mt-0.5 shrink-0" />
          <p>{actionSuccess}</p>
        </div>
      )}

      {filteredRequests.length === 0 ? (
        <div className="px-5 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500">
            <ClipboardList size={22} />
          </div>

          <h2 className="mt-4 text-sm font-semibold text-zinc-200">
            {requests.length === 0
              ? "No join requests yet"
              : "No matching requests"}
          </h2>

          <p className="mt-2 text-sm text-zinc-500">
            {requests.length === 0
              ? "New applications will appear here."
              : "Try another status filter or search term."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-800">
          {filteredRequests.map((request) => (
            <JoinRequestCard
              key={request.request_id}
              request={request}
              processingId={processingId}
              onAction={onOpenConfirmation}
            />
          ))}
        </div>
      )}

      <div className="border-t border-zinc-800 px-4 py-3">
        <p className="text-xs text-zinc-500">
          Showing {filteredRequests.length} of {requests.length} requests
        </p>
      </div>

      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isProcessing) {
              onCancelConfirmation();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-request-confirmation-title"
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="join-request-confirmation-title"
                  className="text-lg font-semibold text-zinc-100"
                >
                  {isRejecting
                    ? "Reject join application"
                    : "Approve join application"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {isRejecting
                    ? "The applicant will be notified that their application was rejected, including your reason."
                    : "This will add the applicant to your server and create or reactivate their player record."}
                </p>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={onCancelConfirmation}
                aria-label="Close confirmation"
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <p className="text-xs text-zinc-500">Minecraft username</p>
              <p className="mt-1 break-all text-sm font-semibold text-zinc-100">
                {pendingAction.request.minecraft_username}
              </p>
            </div>

            {isRejecting && (
              <div className="mt-5">
                <label
                  htmlFor="join-request-rejection-reason"
                  className="mb-2 block text-sm font-medium text-zinc-200"
                >
                  Reason for rejection
                  <span className="ml-1 text-red-400">*</span>
                </label>

                <textarea
                  id="join-request-rejection-reason"
                  value={rejectionReason}
                  onChange={(event) =>
                    onRejectionReasonChange(event.target.value.slice(0, 500))
                  }
                  maxLength={500}
                  rows={4}
                  autoFocus
                  placeholder="Explain why this application is being rejected..."
                  disabled={isProcessing}
                  className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/10 disabled:opacity-50"
                />

                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <p className="text-xs text-zinc-500">
                    This reason will be visible to the applicant.
                  </p>
                  <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                    {rejectionReason.length}/500
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isProcessing}
                onClick={onCancelConfirmation}
                className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  isProcessing ||
                  (isRejecting && (reasonLength === 0 || reasonLength > 500))
                }
                onClick={() =>
                  void onAction(pendingAction.request, pendingAction.action)
                }
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isRejecting
                    ? "bg-red-500 text-white hover:bg-red-400"
                    : "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"
                }`}
              >
                {isProcessing ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : null}
                {isProcessing
                  ? "Processing..."
                  : isRejecting
                    ? "Confirm rejection"
                    : "Confirm approval"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
