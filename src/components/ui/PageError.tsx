import { AlertCircle, ArrowLeft, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type PageErrorProps = {
  variant?: "error" | "access-denied";
  title?: string;
  description: string;
  serverId?: string;
  backTo?: string;
  backLabel?: string;
  children?: ReactNode;
};

export default function PageError({
  variant = "error",
  title,
  description,
  serverId,
  backTo,
  backLabel,
  children,
}: PageErrorProps) {
  const isAccessDenied = variant === "access-denied";

  const resolvedTitle =
    title ?? (isAccessDenied ? "Access denied" : "Something went wrong");

  const destination = backTo ?? (serverId ? `/servers/${serverId}` : undefined);
  const resolvedBackLabel =
    backLabel ?? (serverId ? "Back to server overview" : "Go back");

  const Icon = isAccessDenied ? LockKeyhole : AlertCircle;

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-5 py-10">
      <section
        role="alert"
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center"
      >
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl border ${
            isAccessDenied
              ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
              : "border-red-500/20 bg-red-500/10 text-red-400"
          }`}
        >
          <Icon size={23} />
        </div>

        <h1 className="mt-4 text-lg font-semibold text-zinc-100">
          {resolvedTitle}
        </h1>

        <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>

        {children && <div className="mt-5 text-left">{children}</div>}

        {destination && (
          <div className="mt-6 flex justify-center">
            <Link
              to={destination}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
            >
              <ArrowLeft size={15} />
              {resolvedBackLabel}
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
