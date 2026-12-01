import { Link } from "react-router-dom";
import { Users } from "lucide-react";

type WorkspaceReadyCardProps = {
  serverId: string;
};

export default function WorkspaceReadyCard({
  serverId,
}: WorkspaceReadyCardProps) {
  return (
    <section className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
          <Users size={20} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Your workspace is ready
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Your server workspace is connected. Player management is available,
            and membership, payment, expense, and reporting features will be
            added to this workspace as development continues.
          </p>

          <Link
            to={`/servers/${serverId}/players`}
            className="mt-4 inline-flex items-center text-sm font-medium text-emerald-400 transition hover:text-emerald-300"
          >
            Manage players
            <span className="ml-2" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
