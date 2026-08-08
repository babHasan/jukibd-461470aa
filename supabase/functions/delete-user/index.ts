import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller }, error: authError } = await anonClient.auth.getUser(token);
    if (authError || !caller) throw new Error("Invalid token");

    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id);

    const callerRoles = (roles ?? []).map((r: any) => String(r.role));
    if (!callerRoles.includes("admin") && !callerRoles.includes("super_admin")) {
      throw new Error("Only admins can delete users");
    }

    const body = await req.json();
    const user_id = typeof body?.user_id === "string" ? body.user_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(user_id)) throw new Error("Valid user_id is required");
    if (user_id === caller.id) throw new Error("You cannot delete your own account");

    // Prevent non-super-admins from deleting super admins
    const { data: targetRoles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user_id);
    const targetIsSuper = (targetRoles ?? []).some((r: any) => String(r.role) === "super_admin");
    if (targetIsSuper && !callerRoles.includes("super_admin")) {
      throw new Error("Only a super admin can delete a super admin");
    }

    await supabaseAdmin.from("user_permissions").delete().eq("user_id", user_id);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", user_id);

    const { error: delError } = await supabaseAdmin.auth.admin.deleteUser(user_id);
    if (delError) throw delError;

    await supabaseAdmin.from("profiles").delete().eq("id", user_id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
