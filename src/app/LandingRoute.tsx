import { Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { useAuth } from "../contexts/AuthContext";

const LandingPage = lazy(() => import("../features/landing/LandingPage"));

function LandingLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950">
      <div className="text-sm text-zinc-400">Loading...</div>
    </div>
  );
}

export default function LandingRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LandingLoader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Suspense fallback={<LandingLoader />}>
      <LandingPage />
    </Suspense>
  );
}