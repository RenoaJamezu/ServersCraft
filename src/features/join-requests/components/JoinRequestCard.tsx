import { Check, Clock, LoaderCircle, X } from "lucide-react";
import {
  formatDate,
  statusClasses,
  type JoinRequest,
} from "../utils/joinRequestHelpers";

type JoinRequestCardProps = {
  request: JoinRequest;
  processingId: string | null;
  confirmReject: JoinRequest | null;
  onConfirmRejectChange: (request: JoinRequest | null) => void;
  onAction: (request: JoinRequest, action: "approve" | "reject") => void;
};

export default function JoinRequestCard({
  request,
  processingId,
  confirmReject,
  onConfirmRejectChange,
  onAction,
}: JoinRequestCardProps) {
  const isProcessing = processingId === request.request_id;
  const isRejectConfirmation = confirmReject?.request_id === request.request_id;
  const isDisabled = processingId !== null;

  return (
    <article className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-all text-base font-semibold text-zinc-100">
            {request.minecraft_username}
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            ServersCraft account: {request.applicant_username}
          </p>
        </div>

        <span
          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(request.status)}`}
        >
          {request.status}
        </span>
      </div>

      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-zinc-500">Discord</p>
          <p className="mt-1 text-zinc-300">
            {request.discord_username || "Not provided"}
          </p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Submitted</p>
          <p className="mt-1 flex items-center gap-1.5 text-zinc-300">
            <Clock size={14} className="text-zinc-500" />
            {formatDate(request.created_at)}
          </p>
        </div>
      </div>

      {request.message && (
        <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
          <p className="text-xs font-medium text-zinc-500">
            Application message
          </p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {request.message}
          </p>
        </div>
      )}

      {request.reviewed_at && (
        <p className="mt-3 text-xs text-zinc-500">
          Reviewed {formatDate(request.reviewed_at)}
        </p>
      )}

      {request.status === "pending" && (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-zinc-800 pt-4">
          {isRejectConfirmation ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-red-400">Reject this application?</p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onConfirmRejectChange(null)}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => onAction(request, "reject")}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <X size={14} />
                  )}
                  Confirm rejection
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={isDisabled}
                onClick={() => onAction(request, "reject")}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
              >
                <X size={14} />
                Reject
              </button>

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => onAction(request, "approve")}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {isProcessing ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}
                Approve application
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
