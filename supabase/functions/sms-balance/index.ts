import { createClient } from "https://esm.sh/@supabase/supabase-js@2.99.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    // Require a valid signed-in user
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    
    // Use service role client to verify the user since the standard client might fail on some platforms/configs
    const adminSupabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    
    const { data: userData, error: userErr } = await adminSupabase.auth.getUser(token);
    
    if (userErr || !userData?.user) {
      console.error("Auth error details:", userErr);
      return new Response(JSON.stringify({ error: "Unauthorized", details: "Auth session missing or invalid!" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    const adminSupabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: cfg } = await adminSupabase
      .from("sms_config")
      .select("api_key")
      .limit(1)
      .maybeSingle();

    if (!cfg?.api_key) {
      return new Response(JSON.stringify({ error: "SMS API Key কনফিগার করা হয়নি" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const res = await fetch(
      `http://bulksmsbd.net/api/getBalanceApi?api_key=${encodeURIComponent(cfg.api_key)}`,
    );
    const text = await res.text();

    let balance: number | null = null;
    let raw: unknown = text;
    try {
      const json = JSON.parse(text);
      raw = json;
      const b = json.balance ?? json.data?.balance ?? json.success_message;
      const num = parseFloat(String(b).replace(/[^0-9.]/g, ""));
      if (!Number.isNaN(num)) balance = num;
    } catch {
      const num = parseFloat(text.replace(/[^0-9.]/g, ""));
      if (!Number.isNaN(num)) balance = num;
    }

    return new Response(JSON.stringify({ balance, raw }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
