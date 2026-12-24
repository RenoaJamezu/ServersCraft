
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../utils/supabase";

interface SignUpValues {
  username: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  username: string | null;
  session: Session | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signUp: (values: SignUpValues) => Promise<boolean>;
  signIn: (identifier: string, password: string) => Promise<void>;
  updateUsername: (username: string) => Promise<string>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeUsernameError(error: unknown): Error {
  if (typeof error === "object" && error !== null) {
    const dbError = error as {
      code?: string;
      message?: string;
    };

    const message = dbError.message || "";

    if (
      dbError.code === "23505" ||
      message.toLowerCase().includes("already taken") ||
      message.toLowerCase().includes("duplicate key")
    ) {
      return new Error("That username is already taken. Try another one.");
    }

    if (message) return new Error(message);
  }

  if (error instanceof Error) return error;

  return new Error("Unable to update your username. Please try again.");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const user = session?.user ?? null;

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      setSession(nextSession);
      setLoading(false);

      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
      } else if (event === "SIGNED_OUT") {
        setIsPasswordRecovery(false);
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;

        if (error) {
          console.error("Unable to restore session:", error.message);
          setSession(null);
        } else {
          setSession(data.session);
        }

        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!mounted) return;

        console.error("Unable to restore session:", error);
        setSession(null);
        setLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadUsername() {
      if (!user) {
        setUsername(null);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        console.error("Unable to load profile username:", error.message);
        setUsername(null);
        return;
      }

      setUsername(data?.username ?? null);
    }

    void loadUsername();

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const signUp = useCallback(
    async ({ username, email, password }: SignUpValues) => {
      const normalizedUsername = username.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[A-Za-z0-9_]{3,20}$/.test(normalizedUsername)) {
        throw new Error(
          "Username must be 3–20 characters and contain only letters, numbers, and underscores.",
        );
      }

      if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters.");
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { username: normalizedUsername },
        },
      });

      if (error) throw error;

      return Boolean(data.session);
    },
    [],
  );

  const signIn = useCallback(async (identifier: string, password: string) => {
    const normalizedIdentifier = identifier.trim();

    if (!normalizedIdentifier) {
      throw new Error("Enter your username or email.");
    }

    if (!password) {
      throw new Error("Enter your password.");
    }

    if (normalizedIdentifier.includes("@")) {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedIdentifier.toLowerCase(),
        password,
      });

      if (error) throw error;
      return;
    }

    const { data, error } = await supabase.functions.invoke<{
      access_token: string;
      refresh_token: string;
    }>("username-login", {
      body: {
        username: normalizedIdentifier,
        password,
      },
    });

    if (error) throw error;

    if (!data?.access_token || !data?.refresh_token) {
      throw new Error(
        "Unable to sign in. Check your credentials and try again.",
      );
    }

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    if (sessionError) throw sessionError;
  }, []);

  const updateUsername = useCallback(async (newUsername: string) => {
    const normalizedUsername = newUsername.trim();

    if (!/^[A-Za-z0-9_]{3,20}$/.test(normalizedUsername)) {
      throw new Error(
        "Username must be 3–20 characters and contain only letters, numbers, and underscores.",
      );
    }

    const { data, error } = await supabase.rpc("update_own_username", {
      p_username: normalizedUsername,
    });

    if (error) {
      console.error("Username update RPC failed:", error);
      throw normalizeUsernameError(error);
    }

    if (typeof data !== "string") {
      throw new Error("Unable to confirm the updated username.");
    }

    setUsername(data);
    return data;
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setUsername(null);
    setIsPasswordRecovery(false);
  }, []);

  const value: AuthContextValue = {
    user,
    username,
    session,
    loading,
    isPasswordRecovery,
    clearPasswordRecovery,
    signUp,
    signIn,
    updateUsername,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
