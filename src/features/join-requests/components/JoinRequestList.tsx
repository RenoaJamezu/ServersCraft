
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  MessageSquareText,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import {
  formatDate,
  statusClasses,
  type ApplicationAnswer,
  type JoinRequest,
  type StatusFilter,
} from "../utils/joinRequestHelpers";

import JoinRequestCard from "./JoinRequestCard";
import JoinRequestFilters from "./JoinRequestFilters";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import { useBodyScrollLock } from "../../../hooks/useBodyScrollLock";

const PAGE_SIZE = 8;

type PendingAction = {
  request: JoinRequest;
  action: "approve" | "reject";
};

type JoinRequestListProps = {
  requests: JoinRequest[];
  filteredRequests: JoinRequest[];
  processingId: string | null;
  pendingAction: PendingAction | null;
  rejectionReason: string;
  canApprove: boolean;
  canReject: boolean;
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

function formatAnswer(answer: ApplicationAnswer): string {
  if (answer.answer === null || answer.answer === "") {
    return "Not answered";
  }

  if (typeof answer.answer === "boolean") {
    return answer.answer ? "Yes" : "No";
  }

  if (Array.isArray(answer.answer)) {
    return answer.answer.length > 0
      ? answer.answer.join(", ")
      : "Not answered";
  }

  return answer.answer;
}

function getEditionLabel(edition: JoinRequest["minecraft_edition"]): string {
  switch (edition) {
    case "java":
      return "Java Edition";
    case "bedrock":
      return "Bedrock Edition";
    default:
      return "Not recorded";
  }
}

function DetailSection({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={16} className="text-emerald-400" aria-hidden="true" />
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
          {title}
        </h3>
      </div>

      {children}
    </section>
  );
}

function ApplicationDetailsModal({
  request,
  canApprove,
  canReject,
  processing,
  onClose,
  onAction,
}: {
  request: JoinRequest;
  canApprove: boolean;
  canReject: boolean;
  processing: boolean;
  onClose: () => void;
  onAction: (request: JoinRequest, action: "approve" | "reject") => void;
}) {
  const isPending = request.status === "pending";

  useBodyScrollLock(true);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !processing) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, processing]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-details-title"
        className="flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-zinc-800 bg-zinc-950 shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
              <ClipboardList size={19} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2
                id="application-details-title"
                className="text-base font-semibold text-zinc-100"
              >
                Application details
              </h2>
              <p className="mt-1 break-all text-xs text-zinc-500">
                {request.minecraft_username}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(request.status)}`}
            >
              {request.status}
            </span>

            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              aria-label="Close application details"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <DetailSection title="Applicant information" icon={UserRound}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Minecraft username</p>
                <p className="mt-1 break-all text-sm font-medium text-zinc-100">
                  {request.minecraft_username}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Minecraft edition</p>
                <p className="mt-1 text-sm font-medium text-zinc-200">
                  {getEditionLabel(request.minecraft_edition)}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Discord username</p>
                <p className="mt-1 break-all text-sm text-zinc-200">
                  {request.discord_username || "Not provided"}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Applicant account</p>
                <p className="mt-1 break-all text-sm text-zinc-200">
                  {request.applicant_username || "Unavailable"}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Application status</p>
                <span
                  className={`mt-1.5 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(request.status)}`}
                >
                  {request.status}
                </span>
              </div>
            </div>
          </DetailSection>

          <DetailSection title="Submission information" icon={CalendarDays}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-zinc-500">Submitted</p>
                <p className="mt-1 text-sm text-zinc-200">
                  {formatDate(request.created_at)}
                </p>
              </div>

              <div>
                <p className="text-xs text-zinc-500">Last reviewed</p>
                <p className="mt-1 text-sm text-zinc-200">
                  {request.reviewed_at
                    ? formatDate(request.reviewed_at)
                    : "Not reviewed"}
                </p>
              </div>
            </div>
          </DetailSection>

          <DetailSection title="Application message" icon={MessageSquareText}>
            {request.message ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-300">
                {request.message}
              </p>
            ) : (
              <p className="text-sm italic text-zinc-600">
                No application message provided.
              </p>
            )}
          </DetailSection>

          <DetailSection
            title={`Custom questions and answers (${request.application_answers?.length ?? 0})`}
            icon={ClipboardList}
          >
            {request.application_answers?.length ? (
              <div className="space-y-5">
                {request.application_answers.map((answer) => (
                  <div
                    key={answer.question_id}
                    className="border-b border-zinc-800/70 pb-5 last:border-0 last:pb-0"
                  >
                    <p className="text-sm font-medium leading-6 text-zinc-200">
                      {answer.prompt}
                      {answer.is_required && (
                        <span className="ml-1 text-red-400">*</span>
                      )}
                    </p>

                    {answer.description && (
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-zinc-500">
                        {answer.description}
                      </p>
                    )}

                    <div className="mt-3 rounded-lg border border-zinc-800/70 bg-zinc-900/60 p-3">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                        {formatAnswer(answer)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-zinc-600">
                This application has no custom questions.
              </p>
            )}
          </DetailSection>

          {request.status === "rejected" && request.rejection_reason && (
            <DetailSection title="Rejection reason" icon={CircleAlert}>
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                {request.rejection_reason}
              </p>
            </DetailSection>
          )}
        </div>

        {isPending && (canApprove || canReject) && (
          <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-800 bg-zinc-950 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {canReject && (
              <button
                type="button"
                disabled={processing}
                onClick={() => onAction(request, "reject")}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={14} />
                Reject application
              </button>
            )}

            {canApprove && (
              <button
                type="button"
                disabled={processing}
                onClick={() => onAction(request, "approve")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check size={14} />
                Approve application
              </button>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}

export default function JoinRequestList({
  requests,
  filteredRequests,
  processingId,
  pendingAction,
  rejectionReason,
  canApprove,
  canReject,
  onRejectionReasonChange,
  onCancelConfirmation,
  onAction,
  onOpenConfirmation,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: JoinRequestListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<JoinRequest | null>(
    null,
  );

  const isProcessing = processingId !== null;
  const isRejecting = pendingAction?.action === "reject";
  const reasonLength = rejectionReason.trim().length;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedRequests = filteredRequests.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const showingFrom = filteredRequests.length === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(
    startIndex + PAGE_SIZE,
    filteredRequests.length,
  );

  const goToPage = useCallback(
    (page: number) => {
      setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    },
    [totalPages],
  );

  const openDetails = useCallback((request: JoinRequest) => {
    setSelectedRequest(request);
  }, []);

  const closeDetails = useCallback(() => {
    if (isProcessing) return;
    setSelectedRequest(null);
  }, [isProcessing]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  return (
    <section
      aria-label="Join requests"
      className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
    >
      <JoinRequestFilters
        search={search}
        onSearchChange={(value) => {
          onSearchChange(value);
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(value) => {
          onStatusFilterChange(value);
          setCurrentPage(1);
        }}
      />

      {filteredRequests.length === 0 ? (
        <div className="px-5 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 text-zinc-500">
            <ClipboardList size={22} aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-sm font-semibold text-zinc-200">
            {requests.length === 0
              ? "No join requests yet"
              : "No matching requests"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-zinc-500">
            {requests.length === 0
              ? "New applications will appear here."
              : "Try another status filter or search term."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-800/70">
          {paginatedRequests.map((request) => (
            <JoinRequestCard
              key={request.request_id}
              request={request}
              onViewDetails={openDetails}
            />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-zinc-800 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-zinc-500">
          Showing{" "}
          <span className="font-medium tabular-nums text-zinc-300">
            {showingFrom}–{showingTo}
          </span>{" "}
          of{" "}
          <span className="font-medium tabular-nums text-zinc-300">
            {filteredRequests.length}
          </span>{" "}
          filtered requests
          {filteredRequests.length !== requests.length && (
            <span className="text-zinc-600">
              {" "}
              (out of {requests.length} total)
            </span>
          )}
        </p>

        {filteredRequests.length > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs tabular-nums text-zinc-500">
              Page {safePage} of {totalPages}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goToPage(safePage - 1)}
                disabled={safePage === 1}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <button
                type="button"
                onClick={() => goToPage(safePage + 1)}
                disabled={safePage === totalPages}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedRequest && (
        <ApplicationDetailsModal
          request={selectedRequest}
          canApprove={canApprove}
          canReject={canReject}
          processing={isProcessing}
          onClose={closeDetails}
          onAction={(request, action) => {
            setSelectedRequest(null);
            onOpenConfirmation(request, action);
          }}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title={
            isRejecting ? "Reject join application" : "Approve join application"
          }
          description={
            isRejecting
              ? "The application will be marked as rejected, and this reason will be saved for the applicant to review."
              : "This will add the applicant to your server and create or reactivate their player record."
          }
          confirmLabel={isRejecting ? "Confirm rejection" : "Confirm approval"}
          cancelLabel="Cancel"
          variant={isRejecting ? "danger" : "primary"}
          icon={isRejecting ? CircleAlert : ClipboardList}
          busy={isProcessing}
          onCancel={onCancelConfirmation}
          onConfirm={() =>
            void onAction(pendingAction.request, pendingAction.action)
          }
        >
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <p className="text-xs text-zinc-500">Minecraft username</p>
            <p className="mt-1 break-all text-sm font-semibold text-zinc-100">
              {pendingAction.request.minecraft_username}
            </p>

            <p className="mt-3 text-xs text-zinc-500">Minecraft edition</p>
            <p className="mt-1 text-sm font-medium text-zinc-200">
              {getEditionLabel(pendingAction.request.minecraft_edition)}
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
                className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-red-500/60 focus:ring-2 focus:ring-red-500/10 disabled:opacity-50"
              />

              <div className="mt-1.5 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-500">
                  This reason will be visible to the applicant.
                </p>

                <span className="shrink-0 text-xs tabular-nums text-zinc-500">
                  {rejectionReason.length}/500
                </span>
              </div>

              {reasonLength === 0 && (
                <p className="mt-2 text-xs text-red-400">
                  A rejection reason is required.
                </p>
              )}
            </div>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
