
import {
  Clock3,
  Eye,
  MessageSquareText,
} from "lucide-react";

import {
  formatDate,
  statusClasses,
  type JoinRequest,
} from "../utils/joinRequestHelpers";

type JoinRequestCardProps = {
  request: JoinRequest;
  onViewDetails: (request: JoinRequest) => void;
};

function getEditionLabel(edition: JoinRequest["minecraft_edition"]) {
  switch (edition) {
    case "java":
      return "Java Edition";
    case "bedrock":
      return "Bedrock Edition";
    default:
      return "Edition not recorded";
  }
}

export default function JoinRequestCard({
  request,
  onViewDetails,
}: JoinRequestCardProps) {
  const answerCount = request.application_answers?.length ?? 0;

  return (
    <article className="p-4 transition-colors hover:bg-zinc-800/10 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-sm font-semibold text-emerald-400">
            {request.minecraft_username.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-all text-sm font-semibold text-zinc-100 sm:text-base">
                {request.minecraft_username}
              </h2>

              <span
                aria-label={`Status: ${request.status}`}
                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(request.status)}`}
              >
                {request.status}
              </span>
            </div>

            <p className="mt-1 text-xs text-zinc-500">
              Applied {formatDate(request.created_at)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-zinc-600">Edition:</span>
                <span className="font-medium text-zinc-300">
                  {getEditionLabel(request.minecraft_edition)}
                </span>
              </span>

              <span className="min-w-0 break-all">
                <span className="text-zinc-600">Discord:</span>{" "}
                {request.discord_username || "Not provided"}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText
                  size={13}
                  className="text-zinc-500"
                  aria-hidden="true"
                />
                {answerCount} custom {answerCount === 1 ? "answer" : "answers"}
              </span>

              {request.reviewed_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3
                    size={13}
                    className="text-zinc-500"
                    aria-hidden="true"
                  />
                  Reviewed {formatDate(request.reviewed_at)}
                </span>
              )}
            </div>

            {request.message && (
              <p className="mt-3 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">
                {request.message}
              </p>
            )}

            {request.status === "rejected" && request.rejection_reason && (
              <p className="mt-3 line-clamp-2 text-xs leading-5 text-red-400/80">
                <span className="font-medium text-red-400">
                  Rejection reason:
                </span>{" "}
                {request.rejection_reason}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 sm:justify-end">
          <button
            type="button"
            onClick={() => onViewDetails(request)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/30 hover:bg-emerald-400/5 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:w-auto"
          >
            <Eye size={14} aria-hidden="true" />
            View application
          </button>
        </div>
      </div>
    </article>
  );
}
