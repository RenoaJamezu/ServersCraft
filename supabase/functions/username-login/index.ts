import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function getRequiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function getDefaultKey(name: string): string {
  const keys = JSON.parse(getRequiredEnv(name)) as Record<string, string>;
  const key = keys.default;

  if (!key) throw new Error(`Missing default key in ${name}`);
  return key;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = getRequiredEnv("SUPABASE_URL");
    const publishableKey = getDefaultKey("SUPABASE_PUBLISHABLE_KEYS");
    const secretKey = getDefaultKey("SUPABASE_SECRET_KEYS");

    // Require the project's publishable API key.
    // This key is public; rate limiting and server-side checks provide security.
    if (req.headers.get("apikey") !== publishableKey) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const body = await req.json().catch(() => null);

    if (
      !body ||
      typeof body.username !== "string" ||
      typeof body.password !== "string"
    ) {
      return jsonResponse({ error: "Invalid request" }, 400);
    }

    const username = body.username.trim();
    const password = body.password;

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    if (password.length < 1 || password.length > 128) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    // Prefer headers supplied by the hosting proxy.
    const clientIp =
      req.headers.get("cf-connecting-ip")?.trim() ||
      req.headers.get("x-real-ip")?.trim();

    if (!clientIp || clientIp.length > 100) {
      return jsonResponse({ error: "Unable to process login" }, 503);
    }

    const usernameHash = await sha256(username.toLowerCase());
    const ipHash = await sha256(clientIp);

    const admin = createClient(supabaseUrl, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    // Consume a rate-limit attempt before looking up the account.
    const { data: allowed, error: rateLimitError } = await admin.rpc(
      "consume_username_login_attempt",
      {
        p_username_hash: usernameHash,
        p_ip_hash: ipHash,
      },
    );

    if (rateLimitError) {
      console.error("Username login rate limiter failed");
      return jsonResponse({ error: "Login temporarily unavailable" }, 503);
    }

    if (allowed !== true) {
      return jsonResponse(
        { error: "Too many login attempts. Try again later." },
        429,
      );
    }

    // Resolve the username privately. This RPC returns only the user UUID.
    const { data: userId, error: lookupError } = await admin.rpc(
      "resolve_username_login",
      { p_username: username },
    );

    if (lookupError) {
      console.error("Username lookup failed");
      return jsonResponse({ error: "Login temporarily unavailable" }, 503);
    }

    if (!userId) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    // Retrieve the email only on the server.
    const { data: userResult, error: userError } =
      await admin.auth.admin.getUserById(userId);

    const email = userResult?.user?.email;

    if (userError || !email) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    // Let Supabase Auth verify the actual password.
    const publicClient = createClient(supabaseUrl, publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: authData, error: authError } =
      await publicClient.auth.signInWithPassword({
        email,
        password,
      });

    if (authError || !authData.session) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    // Never return the email or internal user ID.
    return jsonResponse({
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
    });
  } catch (error) {
    console.error(
      "Username login function failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return jsonResponse({ error: "Login temporarily unavailable" }, 500);
  }
});
