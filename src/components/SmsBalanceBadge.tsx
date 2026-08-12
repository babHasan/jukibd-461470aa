import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Loader2, Plus } from "lucide-react";

export function SmsBalanceBadge() {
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
      const { data, error } = await supabase.functions.invoke("sms-balance");
      if (error || data?.error || data?.balance == null) {
        console.error("SMS balance error:", error || data?.error);
        if (data?.error === "Unauthorized") {
          setError(true);
          console.error(`'''Do not make any visual modifications. The phrases I write are commands to understand what I want, not to be written down. Understand their content well, then execute what is required.'''
                                        
                                            
                                            now sent this sms
সম্মানিত গ্রাহক আপনাদের রিপেয়ারের জন্য দেয়া পণ্য গ্রহন করা হয়েছে ৷ আপনাদের Chalan number: {{all_job_numbers}},। ধন্যবাদ - JUKIBD হেল্পলাইন - 01922330126 ।
but see the attached photo here have two job number. need if job number one or more should be sent all job number`);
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
    <div className="hidden sm:inline-flex items-center">
      <Link
        to="/sms-settings#recharge"
        title="SMS রিচার্জ"
        aria-label="SMS রিচার্জ"
        className={`inline-flex items-center justify-center rounded-l-md border border-r-0 px-1.5 h-8 sm:h-10 transition-colors ${
          low
            ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
            : "border-white/20 bg-white/10 text-white/70 hover:bg-white/20"
        }`}
      >
        <Plus className="h-3.5 w-3.5" />
      </Link>
      <button
        onClick={load}
        title="SMS ব্যালেন্স (রিফ্রেশ করতে ক্লিক করুন)"
        className={`inline-flex items-center gap-1.5 rounded-r-md border px-2.5 h-8 sm:h-10 text-xs font-medium transition-colors ${
          low
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-white/20 bg-white/10 text-white/90 hover:bg-white/20"
        }`}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <MessageSquare className="h-3.5 w-3.5" />
        )}
        <span>
          ৳{" "}
          <span className="font-semibold text-white">
            {error ? "—" : balance !== null ? balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "..."}
          </span>
          {estimatedSms !== null && (
            <span className="ml-1 text-[10px] text-white/60">
              (~{estimatedSms.toLocaleString("en-US")} SMS)
            </span>
          )}
        </span>
      </button>
    </div>
  );
}