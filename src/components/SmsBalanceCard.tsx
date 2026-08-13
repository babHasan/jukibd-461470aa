import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Loader2, Plus, AlertTriangle } from "lucide-react";

export function SmsBalanceCard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(false);
    try {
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

  const perSmsPrice = 0.33;
  const estimatedSms = balance !== null ? Math.floor(balance / perSmsPrice) : null;
  const low = balance !== null && balance < 50;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 sm:p-6 shadow-lg h-full">
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10 blur-xl" />
      <div className="relative z-10 flex flex-col h-full justify-between">
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-white/80">
              <MessageSquare className="h-4 w-4" />
              <span className="text-sm font-medium">SMS Balance</span>
            </div>
            <Link
              to="/sms-settings#recharge"
              className="inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition-colors p-2 text-white"
              title="SMS Recharge"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-bold text-white">
              {loading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : error ? (
                "—"
              ) : balance !== null ? (
                `৳ ${balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              ) : (
                "..."
              )}
            </span>
          </div>
          {estimatedSms !== null && (
            <p className="mt-1 text-sm text-white/80">
              ~ {estimatedSms.toLocaleString("en-US")} SMS available
              <span className="ml-1 text-white/60">(@ ৳{perSmsPrice}/SMS)</span>
            </p>
          )}
        </div>
        
        {low && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-medium text-white self-start">
            <AlertTriangle className="h-3.5 w-3.5" />
            Low balance — recharge now
          </div>
        )}
      </div>
    </div>


  );
}