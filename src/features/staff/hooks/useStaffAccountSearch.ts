import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    const query = accountQuery.trim();
    const currentRequestId = ++requestId.current;

    if (!serverId || !enabled || !query || accountResult) {
      setAccountResults([]);
      setAccountSearchError(null);
      setAccountSearchComplete(false);
      setSearching(false);
      return;
    }

    setAccountSearchError(null);
    setAccountSearchComplete(false);

    if (query.length < 1 || query.length > 20) {
      setAccountResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);

    const timeoutId = window.setTimeout(async () => {
      const { data, error: searchError } = await supabase.rpc(
        "search_server_staff_account",
        {
          p_server_id: serverId,
          p_username: query,
        },
      );

      if (requestId.current !== currentRequestId) return;

      if (searchError) {
        setAccountSearchError(searchError.message);
        setAccountResults([]);
      } else {
        setAccountResults((data ?? []) as AccountResult[]);
        setAccountSearchError(null);
      }

      setAccountSearchComplete(true);
      setSearching(false);
    }, debounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [accountQuery, accountResult, serverId, enabled, debounceMs]);

  const updateAccountQuery = (value: string) => {
    setAccountQuery(value);
    setAccountResult(null);
  };

  const selectAccount = (account: AccountResult | null) => {
    setAccountResult(account);
    setAccountQuery(account?.username ?? "");
    setAccountResults([]);
    setAccountSearchError(null);
    setAccountSearchComplete(false);
    setSearching(false);
  };

  const clearAccountSearch = () => {
    setAccountQuery("");
    setAccountResult(null);
    setAccountResults([]);
    setAccountSearchError(null);
    setAccountSearchComplete(false);
    setSearching(false);
  };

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
