import { Check, Clock, X } from "lucide-react";
import {
  formatDate,
  statusClasses,
  type ApplicationAnswer,
  type JoinRequest,
} from "../utils/joinRequestHelpers";

type JoinRequestCardProps = {
  request: JoinRequest;
  processingId: string | null;
  onAction: (request: JoinRequest, action: "approve" | "reject") => void;
};

function formatAnswer(answer: ApplicationAnswer): string {
  if (answer.answer === null || answer.answer === "") {
    return "Not answered";
  }

  if (typeof answer.answer === "boolean") {
    return answer.answer ? "Yes" : "No";
  }

  if (Array.isArray(answer.answer)) {
    return answer.answer.length > 0 ? answer.answer.join(", ") : "Not answered";
  }

  return answer.answer;
}

function ApplicationAnswers({ answers }: { answers: ApplicationAnswer[] }) {
  if (answers.length === 0) return null;

  return (
    <section className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/70 p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
        Custom application answers
      </h3>

      <div className="mt-4 space-y-4">
        {answers.map((answer) => (
          <div
            key={answer.question_id}
            className="border-b border-zinc-800/80 pb-4 last:border-0 last:pb-0"
          >
            <p className="text-sm font-medium text-zinc-200">
              {answer.prompt}
              {answer.is_required && (
                <span className="ml-1 text-red-400" aria-label="Required">
                  *
                </span>
              )}
            </p>

            {answer.description && (
              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-zinc-500">
                {answer.description}
              </p>
            )}

            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
              {formatAnswer(answer)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function JoinRequestCard({
  request,
  processingId,
  onAction,
}: JoinRequestCardProps) {
  const isDisabled = processingId !== null;

  return (
    <article className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-all text-base font-semibold text-zinc-100">
            {request.minecraft_username}
          </h2>
        </div>

        <span
          aria-label={`Status: ${request.status}`}
          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(request.status)}`}
        >
          {request.status}
        </span>
      </div>

      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-zinc-500">Discord</p>
          <p className="mt-1 break-words text-zinc-300">
            {request.discord_username || "Not provided"}
          </p>
        </div>

        <div>
          <p className="text-xs text-zinc-500">Submitted</p>
          <p className="mt-1 flex items-center gap-1.5 text-zinc-300">
            <Clock
              size={14}
              aria-hidden="true"
              className="shrink-0 text-zinc-500"
            />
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

      <ApplicationAnswers answers={request.application_answers ?? []} />

      {request.status === "rejected" && request.rejection_reason && (
        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
          <p className="text-xs font-medium text-red-400">Rejection reason</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
            {request.rejection_reason}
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
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onAction(request, "reject")}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
            Reject
          </button>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onAction(request, "approve")}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check size={14} aria-hidden="true" />
            Approve application
          </button>
        </div>
      )}
    </article>
  );
}
