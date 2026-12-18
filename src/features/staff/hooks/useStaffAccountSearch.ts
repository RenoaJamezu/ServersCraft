
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../../utils/supabase";
import type { AccountResult } from "../types";

interface UseStaffAccountSearchOptions {
  serverId: string | undefined;
  enabled?: boolean;
  debounceMs?: number;
}

export function useStaffAccountSearch({
  serverId,
  enabled = true,
  debounceMs = 400,
}: UseStaffAccountSearchOptions) {
  const [accountQuery, setAccountQuery] = useState("");
  const [accountResults, setAccountResults] = useState<AccountResult[]>([]);
  const [accountResult, setAccountResult] = useState<AccountResult | null>(
    null,
  );
  const [accountSearchError, setAccountSearchError] = useState<string | null>(
    null,
  );
  const [accountSearchComplete, setAccountSearchComplete] = useState(false);
  const [searching, setSearching] = useState(false);

  const requestId = useRef(0);
  const previousContext = useRef({ serverId, enabled });

  useEffect(() => {
    const contextChanged =
      previousContext.current.serverId !== serverId ||
      previousContext.current.enabled !== enabled;

    if (contextChanged) {
      previousContext.current = { serverId, enabled };
      requestId.current += 1;

      setAccountQuery("");
      setAccountResults([]);
      setAccountResult(null);
      setAccountSearchError(null);
      setAccountSearchComplete(false);
      setSearching(false);

      return;
    }

    const query = accountQuery.trim();
    const currentRequestId = ++requestId.current;

    if (!serverId || !enabled || !query || accountResult) {
      setAccountResults([]);
      setAccountSearchError(null);
      setAccountSearchComplete(false);
      setSearching(false);

      return;
    }

    if (query.length < 3 || query.length > 20) {
      setAccountResults([]);
      setAccountSearchError(null);
      setAccountSearchComplete(false);
      setSearching(false);

      return;
    }

    setAccountSearchError(null);
    setAccountSearchComplete(false);
    setSearching(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc(
          "search_server_staff_account",
          {
            p_server_id: serverId,
            p_username: query,
          },
        );

        if (requestId.current !== currentRequestId) return;

        if (error) {
          setAccountSearchError(error.message);
          setAccountResults([]);
        } else {
          setAccountResults((data ?? []) as AccountResult[]);
          setAccountSearchError(null);
        }

        setAccountSearchComplete(true);
      } catch (error) {
        if (requestId.current !== currentRequestId) return;

        setAccountSearchError(
          error instanceof Error
            ? error.message
            : "Unable to search for accounts.",
        );
        setAccountResults([]);
        setAccountSearchComplete(true);
      } finally {
        if (requestId.current === currentRequestId) {
          setSearching(false);
        }
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timeoutId);
      requestId.current += 1;
    };
  }, [accountQuery, accountResult, serverId, enabled, debounceMs]);

  const updateAccountQuery = useCallback((value: string) => {
    setAccountQuery(value);
    setAccountResult(null);
  }, []);

  const selectAccount = useCallback((account: AccountResult | null) => {
    setAccountResult(account);
    setAccountQuery(account?.username ?? "");
    setAccountResults([]);
    setAccountSearchError(null);
    setAccountSearchComplete(false);
    setSearching(false);
  }, []);

  const clearAccountSearch = useCallback(() => {
    setAccountQuery("");
    setAccountResult(null);
    setAccountResults([]);
    setAccountSearchError(null);
    setAccountSearchComplete(false);
    setSearching(false);
  }, []);

  return {
    accountQuery,
    accountResults,
    accountResult,
    accountSearchError,
    accountSearchComplete,
    searching,
    setAccountQuery: updateAccountQuery,
    setAccountResult: selectAccount,
    clearAccountSearch,
  };
}
