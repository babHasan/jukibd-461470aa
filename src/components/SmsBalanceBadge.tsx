import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Loader2, Plus } from "lucide-react";

const CACHE_KEY = "sms_balance_cache";

export function SmsBalanceBadge() {
  const [balance, setBalance] = useState<number | null>(() => {
    const c = typeof window !== "undefined" ? localStorage.getItem(CACHE_KEY) : null;
    return c ? Number(c) : null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load(retry = 0): Promise<void> {
    setLoading(true);
    try {
      let { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const refreshed = await supabase.auth.refreshSession();
        session = refreshed.data.session;
      }
      if (session) {
        let lastErr: unknown = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          const { data, error: invokeError } = await supabase.functions.invoke("sms-balance", {
            body: {},
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          if (!invokeError && !data?.error && data?.balance != null) {
            setBalance(Number(data.balance));
            localStorage.setItem(CACHE_KEY, String(Number(data.balance)));
            setError(false);
            setLoading(false);
            return;
          }
          lastErr = invokeError || data?.error;
          if (attempt === 0) {
            const refreshed = await supabase.auth.refreshSession();
            if (refreshed.data.session) session = refreshed.data.session;
          }
        }
        console.error("SMS balance error:", lastErr);
      }
    } catch (err) {
      console.error("SMS balance fetch failed:", err);
    }
    setLoading(false);
    // Transient failures (cold start / expired token / network) — retry a few times
    if (retry < 3) {
      setTimeout(() => load(retry + 1), 3000 * (retry + 1));
    } else {
      setError(true);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(() => load(), 60 * 1000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") load();
    });
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      sub.subscription.unsubscribe();
    };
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
        onClick={() => load()}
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
