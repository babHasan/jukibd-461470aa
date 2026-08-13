import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Loader2, Plus } from "lucide-react";

export function SmsBalanceBadge() {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn("No active session found when loading SMS balance");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke("sms-balance", {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });
      if (error || data?.error || data?.balance == null) {
        console.error("SMS balance error:", error || data?.error);
        if (data?.error === "Unauthorized") {
          setError(true);
          console.error(`'''Do not make any visual modifications. The phrases I write are commands to understand what I want, not to be written down. Understand their content well, then execute what is required.'''
                                        
                                            
                                            For the code present, I get the error below.

Please think step-by-step in order to resolve it.
\`\`\`
# Error number 1:
#################

Edge function returned 401: Error, {"error":"Unauthorized","details":"Auth session missing or invalid!"}

{
  "timestamp": 1786598660634,
  "error_type": "RUNTIME_ERROR",
  "filename": "supabase/functions/sms-balance/index.ts",
  "lineno": 0,
  "colno": 0,
  "stack": "not_applicable",
  "has_blank_screen": true
}

# Error number 2:
#################

Edge function returned 401: Error, {"error":"Unauthorized","details":"Auth session missing or invalid!","debug_info":"Auth session missing!"}

{
  "timestamp": 1786598740289,
  "error_type": "RUNTIME_ERROR",
  "filename": "supabase/functions/sms-balance/index.ts",
  "lineno": 0,
  "colno": 0,
  "stack": "not_applicable",
  "has_blank_screen": true
}
\`\`\``);

        }
        setError(true);
      } else {
        setBalance(Number(data.balance));
      }
    } catch (err) {
      console.error("SMS balance fetch failed:", err);
      setError(true);
    }
    setLoading(false);
  }


  useEffect(() => {
    load();
    const id = setInterval(load, 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const low = balance !== null && balance < 50;
  const perSmsPrice = 0.33;
  const estimatedSms = balance !== null ? Math.floor(balance / perSmsPrice) : null;

  return (
    <div className="inline-flex items-center">
      <Link
        to="/sms-settings#recharge"
        title="SMS রিচার্জ"
        aria-label="SMS রিচার্জ"
        className={`inline-flex items-center justify-center rounded-l-md border border-r-0 px-1.5 h-7 transition-colors ${
          low
            ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
            : "border-black/80 bg-white/20 text-slate-500 hover:bg-white/30"
        }`}
      >
        <Plus className="h-3.5 w-3.5" />
      </Link>
      <button
        onClick={load}
        title="SMS ব্যালেন্স (রিফ্রেশ করতে ক্লিক করুন)"
        className={`inline-flex items-center gap-1.5 rounded-r-md border px-2.5 h-7 text-[10px] sm:text-xs font-medium transition-colors cursor-pointer ${
          low
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-black/80 bg-white/10 text-slate-700 hover:bg-white/20 shadow-sm"
        }`}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
        ) : (
          <MessageSquare className="h-3.5 w-3.5 text-slate-500" />
        )}
        <span>
          ৳{" "}
          <span className="font-semibold text-slate-900">
            {error ? "—" : balance !== null ? balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "..."}
          </span>
          {estimatedSms !== null && (
            <span className="ml-1 text-[9px] text-slate-500 font-medium">
              (~{estimatedSms.toLocaleString("en-US")} SMS)
            </span>
          )}
        </span>
      </button>
    </div>
  );
}