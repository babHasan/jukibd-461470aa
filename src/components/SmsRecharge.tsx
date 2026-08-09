import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Wallet, Plus, ExternalLink, Trash2, Info } from "lucide-react";

export const RECHARGE_PORTAL_URL = "https://login.bulksmsbd.net/recharge";
export const BKASH_GATEWAY_URL = "https://bulksmsbd.net/bkash/newindex";
export const SMS_RATE = 0.33;
export const BKASH_CHARGE_PCT = 1.5;
export const RATE_NON_MASKING = 0.35;
export const RATE_MASKING = 0.55;

interface Recharge {
  id: string;
  recharge_date: string;
  amount: number;
  sms_count: number;
  payment_method: string;
  reference_no: string;
  remarks: string;
  created_by_name: string;
}

const paymentMethods = ["bKash", "Nagad", "Rocket", "Bank", "Cash", "Other"];

export function SmsRecharge() {
  const [rows, setRows] = useState<Recharge[]>([]);
  const [saving, setSaving] = useState(false);
  const [bkashAmount, setBkashAmount] = useState("");
  const [bkashSaving, setBkashSaving] = useState(false);
  const [form, setForm] = useState({
    recharge_date: new Date().toISOString().slice(0, 10),
    amount: "",
    sms_count: "",
    payment_method: "bKash",
    reference_no: "",
    remarks: "",
  });

  useEffect(() => {
    fetchRows();
  }, []);

  async function fetchRows() {
    const { data } = await supabase
      .from("sms_recharges")
      .select("*")
      .order("recharge_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);
    setRows((data as Recharge[]) || []);
  }

  async function handleSave() {
    const amount = Number(form.amount);
    if (!form.recharge_date || !amount || amount <= 0) {
      toast.error("তারিখ ও সঠিক টাকার পরিমাণ দিন");
      return;
    }
    setSaving(true);
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id ?? null;
    let name = "";
    if (uid) {
      const { data: profile } = await supabase.from("profiles").select("name").eq("id", uid).maybeSingle();
      name = profile?.name || "";
    }
    const { error } = await supabase.from("sms_recharges").insert({
      recharge_date: form.recharge_date,
      amount,
      sms_count: Number(form.sms_count) || 0,
      payment_method: form.payment_method,
      reference_no: form.reference_no.trim(),
      remarks: form.remarks.trim(),
      created_by: uid,
      created_by_name: name,
    });
    if (error) {
      toast.error("সেভ ব্যর্থ: " + error.message);
    } else {
      toast.success("রিচার্জ রেকর্ড সেভ হয়েছে");
      setForm({
        recharge_date: new Date().toISOString().slice(0, 10),
        amount: "",
        sms_count: "",
        payment_method: form.payment_method,
        reference_no: "",
        remarks: "",
      });
      fetchRows();
    }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    const { error } = await supabase.from("sms_recharges").delete().eq("id", id);
    if (error) {
      toast.error("মুছে ফেলা যায়নি: " + error.message);
    } else {
      toast.success("রেকর্ড মুছে ফেলা হয়েছে");
      fetchRows();
    }
  }

  async function handleBkashSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(bkash.amount);
    if (!amount || amount <= 0) {
      toast.error("টাকার পরিমাণ দিন");
      return;
    }
    if (amount < 50) {
      toast.error("সর্বনিম্ন ৫০ টাকা রিচার্জ করতে হবে");
      return;
    }
    if (!bkash.trxid.trim()) {
      toast.error("bKash TrxID দিন");
      return;
    }
    setBkash((s) => ({ ...s, submitting: true }));
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id ?? null;
    let name = "";
    if (uid) {
      const { data: profile } = await supabase.from("profiles").select("name").eq("id", uid).maybeSingle();
      name = profile?.name || "";
    }
    const { error } = await supabase.from("sms_recharges").insert({
      recharge_date: new Date().toISOString().slice(0, 10),
      amount,
      sms_count: Math.floor(amount / SMS_RATE),
      payment_method: "bKash",
      reference_no: bkash.trxid.trim(),
      remarks: `bKash payment to ${BKASH_PAYMENT_NUMBER}`,
      created_by: uid,
      created_by_name: name,
    });
    if (error) {
      toast.error("রিচার্জ রেকর্ড সেভ ব্যর্থ: " + error.message);
    } else {
      toast.success("bKash রিচার্জ রেকর্ড যোগ হয়েছে");
      setBkash({ amount: "", trxid: "", submitting: false });
      fetchRows();
    }
    setBkash((s) => ({ ...s, submitting: false }));
  }

  function copyNumber() {
    navigator.clipboard.writeText(BKASH_PAYMENT_NUMBER);
    setCopied(true);
    toast.success("নম্বর কপি হয়েছে");
    setTimeout(() => setCopied(false), 2000);
  }

  const totalAmount = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalSms = rows.reduce((s, r) => s + Number(r.sms_count || 0), 0);

  return (
    <Card id="recharge">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              SMS ব্যালেন্স রিচার্জ
            </CardTitle>
            <CardDescription className="text-xs">
              BulkSMSBD পোর্টালে রিচার্জ করুন, তারপর নিচে রেকর্ডটি লিখে রাখুন
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <a href={RECHARGE_PORTAL_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-1" />
              রিচার্জ পোর্টাল
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* bKash quick payment */}
        <Card className="border-pink-200 bg-gradient-to-br from-pink-50 to-rose-50 dark:border-pink-900/40 dark:from-pink-950/30 dark:to-rose-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-pink-700 dark:text-pink-300">
              <Smartphone className="h-4 w-4" />
              bKash পেমেন্ট
            </CardTitle>
            <CardDescription className="text-xs text-pink-700/80 dark:text-pink-300/80">
              নিচের নম্বরে Send Money করুন, তারপর TrxID জমা দিন
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-pink-100 bg-white/70 dark:bg-background/60 p-4">
              <div className="flex-1 space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  bKash Payment Number
                </p>
                <p className="text-lg font-bold tracking-wide">{BKASH_PAYMENT_NUMBER}</p>
                <p className="text-xs text-muted-foreground">সর্বনিম্ন ৫০ টাকা</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyNumber}
                className="shrink-0 border-pink-200 hover:bg-pink-100 dark:hover:bg-pink-900/40"
              >
                {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied ? "কপি হয়েছে" : "নম্বর কপি করুন"}
              </Button>
            </div>

            <form onSubmit={handleBkashSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-2">
                <Label className="text-sm font-semibold">টাকার পরিমাণ</Label>
                <Input
                  type="number"
                  min="50"
                  step="1"
                  value={bkash.amount}
                  onChange={(e) => setBkash({ ...bkash, amount: e.target.value })}
                  placeholder="যেমন 500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-semibold">bKash TrxID</Label>
                <Input
                  value={bkash.trxid}
                  onChange={(e) => setBkash({ ...bkash, trxid: e.target.value })}
                  placeholder="ট্রানজেকশন আইডি"
                />
              </div>
              <Button
                type="submit"
                disabled={bkash.submitting}
                className="bg-pink-600 hover:bg-pink-700 text-white"
              >
                <Plus className="h-4 w-4 mr-1" />
                {bkash.submitting ? "সেভ হচ্ছে..." : "Submit"}
              </Button>
            </form>
            {bkash.amount && Number(bkash.amount) >= 50 && (
              <p className="text-xs text-muted-foreground">
                অনুমানিত SMS: {" "}
                <span className="font-semibold text-foreground">
                  {Math.floor(Number(bkash.amount) / SMS_RATE).toLocaleString("en-US")}টি
                </span>{" "}
                (@ ৳{SMS_RATE}/SMS)
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-semibold">তারিখ</Label>
            <Input
              type="date"
              value={form.recharge_date}
              onChange={(e) => setForm({ ...form, recharge_date: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">টাকার পরিমাণ</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => {
                const v = e.target.value;
                const n = Number(v);
                setForm({
                  ...form,
                  amount: v,
                  sms_count: v && n > 0 ? String(Math.floor(n / SMS_RATE)) : "",
                });
              }}
              placeholder="যেমন 1000"
            />
            <p className="text-xs text-muted-foreground">রেট: প্রতি SMS ৳{SMS_RATE}</p>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">SMS সংখ্যা</Label>
            <Input
              type="number"
              min="0"
              value={form.sms_count}
              onChange={(e) => setForm({ ...form, sms_count: e.target.value })}
              placeholder="যেমন 3000"
            />
            <p className="text-xs text-muted-foreground">টাকার পরিমাণ থেকে অটো হিসাব (এডিট করা যাবে)</p>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">পেমেন্ট মেথড</Label>
            <select
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {paymentMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">রেফারেন্স / TrxID</Label>
            <Input
              value={form.reference_no}
              onChange={(e) => setForm({ ...form, reference_no: e.target.value })}
              placeholder="ট্রানজেকশন নম্বর"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">মন্তব্য</Label>
            <Input
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="ঐচ্ছিক"
            />
          </div>
        </div>
        <Button onClick={handleSave} disabled={saving} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          {saving ? "সেভ হচ্ছে..." : "রিচার্জ যোগ করুন"}
        </Button>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>তারিখ</TableHead>
                <TableHead className="text-right">টাকা</TableHead>
                <TableHead className="text-right">SMS</TableHead>
                <TableHead>মেথড</TableHead>
                <TableHead>রেফারেন্স</TableHead>
                <TableHead>যিনি যোগ করেছেন</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground text-sm py-6">
                    কোনো রিচার্জ রেকর্ড নেই
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap text-xs">
                        {new Date(r.recharge_date).toLocaleDateString("bn-BD")}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ৳{Number(r.amount).toLocaleString("en-US")}
                      </TableCell>
                      <TableCell className="text-right">{r.sms_count || "—"}</TableCell>
                      <TableCell className="text-xs">{r.payment_method || "—"}</TableCell>
                      <TableCell className="font-mono text-xs">{r.reference_no || "—"}</TableCell>
                      <TableCell className="text-xs">{r.created_by_name || "—"}</TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(r.id)}
                          aria-label="রেকর্ড মুছুন"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/40 font-semibold">
                    <TableCell>মোট</TableCell>
                    <TableCell className="text-right">৳{totalAmount.toLocaleString("en-US")}</TableCell>
                    <TableCell className="text-right">{totalSms.toLocaleString("en-US")}</TableCell>
                    <TableCell colSpan={4} />
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}