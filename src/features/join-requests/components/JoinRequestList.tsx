import { CircleAlert, ClipboardList } from "lucide-react";
import type { JoinRequest, StatusFilter } from "../utils/joinRequestHelpers";
import JoinRequestCard from "./JoinRequestCard";
import JoinRequestFilters from "./JoinRequestFilters";

type JoinRequestListProps = {
  requests: JoinRequest[];
  filteredRequests: JoinRequest[];
  processingId: string | null;
  actionError: string;
  confirmReject: JoinRequest | null;
  onConfirmRejectChange: (request: JoinRequest | null) => void;
  onAction: (request: JoinRequest, action: "approve" | "reject") => void;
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
  confirmReject,
  onConfirmRejectChange,
  onAction,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: JoinRequestListProps) {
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
              confirmReject={confirmReject}
              onConfirmRejectChange={onConfirmRejectChange}
              onAction={onAction}
            />
          ))}
        </div>
      )}

      <div className="border-t border-zinc-800 px-4 py-3">
        <p className="text-xs text-zinc-500">
          Showing {filteredRequests.length} of {requests.length} requests
        </p>
      </div>
    </section>
  );
}
