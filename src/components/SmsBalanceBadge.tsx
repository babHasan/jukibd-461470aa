import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Loader2 } from "lucide-react";

export function SmsBalanceBadge() {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);
    const { data, error } = await supabase.functions.invoke("sms-balance");
    if (error || data?.balance == null) {
      setError(true);
    } else {
      setBalance(Number(data.balance));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const low = balance !== null && balance < 50;

  return (
    <button
      onClick={load}
      title="SMS ব্যালেন্স (রিফ্রেশ করতে ক্লিক করুন)"
      className={`hidden sm:inline-flex items-center gap-1.5 rounded-md border px-2.5 h-8 sm:h-10 text-xs font-medium transition-colors ${
        low
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <MessageSquare className="h-3.5 w-3.5" />
      )}
      <span>
        SMS:{" "}
        <span className="font-semibold text-foreground">
          {error ? "—" : balance !== null ? balance.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "..."}
        </span>
      </span>
    </button>
  );
}