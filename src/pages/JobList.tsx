import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ClipboardList, Phone, ChevronRight, Download, Upload } from "lucide-react";
import * as XLSX from "xlsx";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { CompletionWizard } from "@/components/CompletionWizard";
import { DeliveryWizard } from "@/components/DeliveryWizard";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface Job {
  id: string;
  job_number: string;
  brand_name: string;
  model_name: string;
  board_name: string;
  board_serial: string;
  details_of_problem: string;
  remarks: string;
  customer_name: string;
  customer_mobile: string;
  company_name: string;
  branch_name: string;
  factory_challan_number: string;
  job_date: string;
  status: string;
  created_at: string;
  customer_id: string | null;
}

interface JobGroup {
  key: string;
  customer_name: string;
  company_name: string;
  customer_mobile: string;
  branch_name: string;
  factory_challan_number: string;
  job_date: string;
  jobs: Job[];
}

const jobStatusFlow = ["received", "diagnosing", "in-progress", "completed", "picked-up"];
const jobStatusLabels: Record<string, string> = {
  received: "Received",
  diagnosing: "Diagnosing",
  "in-progress": "In Progress",
  completed: "Completed",
  "picked-up": "Picked Up",
};
const statusColors: Record<string, string> = {
  received: "bg-blue-100 text-blue-800",
  diagnosing: "bg-yellow-100 text-yellow-800",
  "in-progress": "bg-orange-100 text-orange-800",
  completed: "bg-green-100 text-green-800",
  "picked-up": "bg-gray-100 text-gray-800",
};
const rowBgColors: Record<string, string> = {
  received: "bg-blue-50",
  diagnosing: "bg-yellow-50",
  "in-progress": "bg-orange-50",
  completed: "bg-green-50",
  "picked-up": "bg-gray-50",
};
function getGroupStatus(jobs: Job[]): string {
  const statuses = jobs.map((j) => j.status);
  const unique = [...new Set(statuses)];
  if (unique.length === 1) return unique[0];
  for (const s of jobStatusFlow) {
    if (unique.includes(s)) return s;
  }
  return statuses[0];
}

export default function JobList() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [mobileFilter, setMobileFilter] = useState("all");
  const [perPage, setPerPage] = useState("10");
  const [currentPage, setCurrentPage] = useState(1);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardJobs, setWizardJobs] = useState<Job[]>([]);
  const [deliveryWizardOpen, setDeliveryWizardOpen] = useState(false);
  const [deliveryWizardJobs, setDeliveryWizardJobs] = useState<Job[]>([]);

  async function fetchJobs() {
    setLoading(true);
    const pageSize = 1000;
    let from = 0;
    const all: any[] = [];
    while (true) {
      const { data, error } = await supabase
        .from("jobs")
        .select("*, clients(contact_number, company_name)")
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);
      if (error || !data) break;
      all.push(...data);
      if (data.length < pageSize) break;
      from += pageSize;
    }
    setJobs(all.map((j: any) => ({
      ...j,
      customer_mobile: j.clients?.contact_number || "",
      company_name: j.clients?.company_name || "",
    })));
    setLoading(false);
  }

  useEffect(() => { fetchJobs(); }, []);

  // Fallback: if user searches a specific job number/challan and local filter finds nothing,
  // query the DB directly and merge the missing row into state so it becomes visible.
  useEffect(() => {
    const term = search.trim();
    if (term.length < 2) return;
    if (loading) return;
    const localHit = jobs.some(
      (j) =>
        (j.job_number || "").toLowerCase() === term.toLowerCase() ||
        (j.factory_challan_number || "").toLowerCase() === term.toLowerCase()
    );
    if (localHit) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("jobs")
        .select("*, clients(contact_number, company_name)")
        .or(`job_number.ilike.%${term}%,factory_challan_number.ilike.%${term}%`)
        .limit(50);
      if (cancelled || !data || data.length === 0) return;
      const mapped = data.map((j: any) => ({
        ...j,
        customer_mobile: j.clients?.contact_number || "",
        company_name: j.clients?.company_name || "",
      }));
      setJobs((prev) => {
        const ids = new Set(prev.map((p) => p.id));
        const additions = mapped.filter((m: any) => !ids.has(m.id));
        return additions.length ? [...additions, ...prev] : prev;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [search, loading, jobs]);


  function handleExport() {
    const exportData = jobs.map((j, i) => ({
      "SL": i + 1,
      "Job Number": j.job_number,
      "Job Date": j.job_date,
      "Customer Name": j.customer_name,
      "Company Name": j.company_name,
      "Mobile": j.customer_mobile,
      "Branch": j.branch_name,
      "Brand": j.brand_name,
      "Model": j.model_name,
      "Board": j.board_name,
      "Board Serial": j.board_serial,
      "Details of Problem": j.details_of_problem,
      "Remarks": j.remarks,
      "Factory Challan": j.factory_challan_number,
      "Status": j.status,
      "Charge Type": (j as any).charge_type || "",
      "Service Charge": (j as any).service_charge || 0,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Jobs");
    XLSX.writeFile(wb, `Job_List_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("Job list exported successfully");
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);
        if (rows.length === 0) {
          toast.error("No data found in file");
          return;
        }
        let imported = 0;
        for (const row of rows) {
          const jobNumber = row["Job Number"] || row["job_number"];
          if (!jobNumber) continue;
          const { error } = await supabase.from("jobs").upsert({
            job_number: jobNumber,
            job_date: row["Job Date"] || row["job_date"] || new Date().toISOString().slice(0, 10),
            customer_name: row["Customer Name"] || row["customer_name"] || "",
            branch_name: row["Branch"] || row["branch_name"] || "",
            brand_name: row["Brand"] || row["brand_name"] || "",
            model_name: row["Model"] || row["model_name"] || "",
            board_name: row["Board"] || row["board_name"] || "",
            board_serial: row["Board Serial"] || row["board_serial"] || "",
            details_of_problem: row["Details of Problem"] || row["details_of_problem"] || "",
            remarks: row["Remarks"] || row["remarks"] || "",
            factory_challan_number: row["Factory Challan"] || row["factory_challan_number"] || "",
            status: row["Status"] || row["status"] || "received",
            charge_type: row["Charge Type"] || row["charge_type"] || "Normal",
            service_charge: Number(row["Service Charge"] || row["service_charge"] || 0),
          }, { onConflict: "job_number" });
          if (!error) imported++;
        }
        toast.success(`${imported} jobs imported successfully`);
        fetchJobs();
      } catch (err) {
        toast.error("Failed to read file");
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  }

  async function handleGroupStatusUpdate(group: JobGroup) {
    // Check if any job is transitioning from in-progress to completed
    const inProgressJobs = group.jobs.filter((j) => j.status === "in-progress");
    if (inProgressJobs.length > 0) {
      setWizardJobs(group.jobs);
      setWizardOpen(true);
      return;
    }
    // Check if any job is transitioning from completed to picked-up
    const completedJobs = group.jobs.filter((j) => j.status === "completed");
    if (completedJobs.length > 0) {
      setDeliveryWizardJobs(group.jobs);
      setDeliveryWizardOpen(true);
      return;
    }

    const jobsToUpdate = group.jobs.filter((j) => {
      const idx = jobStatusFlow.indexOf(j.status);
      return idx < jobStatusFlow.length - 1;
    });
    if (jobsToUpdate.length === 0) return;

    for (const job of jobsToUpdate) {
      const idx = jobStatusFlow.indexOf(job.status);
      const next = jobStatusFlow[idx + 1];
      const { error } = await supabase.from("jobs").update({ status: next }).eq("id", job.id);
      if (error) {
        toast.error(`Failed to update ${job.job_number}`);
        return;
      }
    }
    toast.success("Status updated for all jobs in this group");
    fetchJobs();
  }

  const companyOptions = useMemo(() => {
    const set = new Set(jobs.map((j) => j.company_name).filter(Boolean));
    return Array.from(set).sort();
  }, [jobs]);

  const mobileOptions = useMemo(() => {
    const set = new Set(jobs.map((j) => j.customer_mobile).filter(Boolean));
    return Array.from(set).sort();
  }, [jobs]);

  const filtered = jobs.filter((j) => {
    const s = search.toLowerCase();
    const matchesSearch =
      j.company_name.toLowerCase().includes(s) ||
      j.customer_mobile.toLowerCase().includes(s) ||
      j.job_number.toLowerCase().includes(s) ||
      j.factory_challan_number.toLowerCase().includes(s) ||
      j.customer_name.toLowerCase().includes(s) ||
      j.brand_name.toLowerCase().includes(s) ||
      j.model_name.toLowerCase().includes(s) ||
      j.board_name.toLowerCase().includes(s) ||
      j.board_serial.toLowerCase().includes(s) ||
      j.branch_name.toLowerCase().includes(s);
    const matchesStatus = statusFilter === "all" || j.status === statusFilter;
    const matchesCompany = companyFilter === "all" || j.company_name === companyFilter;
    const matchesMobile = mobileFilter === "all" || j.customer_mobile === mobileFilter;
    return matchesSearch && matchesStatus && matchesCompany && matchesMobile;
  });

  const groups = useMemo(() => {
    const map = new Map<string, JobGroup>();
    for (const job of filtered) {
      const key = `${job.customer_id || job.customer_name}_${job.job_date}_${job.factory_challan_number}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          customer_name: job.customer_name,
          company_name: job.company_name,
          customer_mobile: job.customer_mobile,
          branch_name: job.branch_name,
          factory_challan_number: job.factory_challan_number,
          job_date: job.job_date,
          jobs: [],
        });
      }
      map.get(key)!.jobs.push(job);
    }
    return Array.from(map.values());
  }, [filtered]);

  const totalGroups = groups.length;
  const paginatedGroups = perPage === "all"
    ? groups
    : groups.slice((currentPage - 1) * parseInt(perPage), currentPage * parseInt(perPage));
  const totalPages = perPage === "all" ? 1 : Math.ceil(totalGroups / parseInt(perPage));

  useEffect(() => { setCurrentPage(1); }, [search, statusFilter, companyFilter, mobileFilter, perPage]);

  return (
    <AppLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-bold text-foreground">JOB LIST</h2>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-1" onClick={handleExport}>
                <Download className="h-4 w-4" /> Export
              </Button>
              <label>
                <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImport} />
                <Button variant="outline" size="sm" className="gap-1" asChild>
                  <span><Upload className="h-4 w-4" /> Import</span>
                </Button>
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Select value={perPage} onValueChange={setPerPage}>
              <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground">records</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:flex-wrap">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9 w-full sm:w-56" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-40">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="diagnosing">Diagnosing</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="picked-up">Picked Up</SelectItem>
              </SelectContent>
            </Select>
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="All Companies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Companies</SelectItem>
                {companyOptions.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={mobileFilter} onValueChange={setMobileFilter}>
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="All Mobiles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Mobiles</SelectItem>
                {mobileOptions.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block rounded-lg border bg-card overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 font-semibold">SL</TableHead>
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Customer & Info</TableHead>
                <TableHead className="font-semibold">Service</TableHead>
                <TableHead className="font-semibold">Challan / Job Number</TableHead>
                <TableHead className="font-semibold text-right">Change Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
              ) : paginatedGroups.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No jobs found</TableCell></TableRow>
              ) : (
                paginatedGroups.map((group, gIdx) => (
                  <TableRow key={group.key} className={`align-top border-b ${rowBgColors[getGroupStatus(group.jobs)] || ""}`}>
                    <TableCell className="text-sm font-medium">
                      {perPage === "all" ? gIdx + 1 : (currentPage - 1) * parseInt(perPage) + gIdx + 1}
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap">{group.job_date}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-sm">
                        <p><span className="font-semibold">Name:</span> {group.customer_name}</p>
                        {group.company_name && (
                          <p><span className="font-semibold">Company:</span> {group.company_name}</p>
                        )}
                        {group.customer_mobile && (
                          <p className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {group.customer_mobile}
                          </p>
                        )}
                        {group.branch_name && (
                          <p><span className="font-semibold">Branch:</span> {group.branch_name}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="rounded border overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                             <tr className="bg-muted/60">
                               <th className="px-3 py-1.5 text-left font-semibold text-xs">Board</th>
                               <th className="px-3 py-1.5 text-left font-semibold text-xs">Board Number</th>
                               <th className="px-3 py-1.5 text-left font-semibold text-xs">Job Number</th>
                               <th className="px-3 py-1.5 text-left font-semibold text-xs">Status</th>
                               <th className="px-3 py-1.5 text-left font-semibold text-xs">Charge Type</th>
                               <th className="px-3 py-1.5 text-right font-semibold text-xs">Service Charge</th>
                             </tr>
                           </thead>
                           <tbody>
                             {group.jobs.map((job) => (
                               <tr
                                 key={job.id}
                                 className="border-t cursor-pointer hover:bg-accent/10 transition-colors"
                                 onClick={() => navigate(`/job/${job.id}`)}
                               >
                                 <td className="px-3 py-1.5 text-xs">
                                   <span>{job.board_name}</span>
                                 </td>
                                 <td className="px-3 py-1.5 text-xs">
                                   {job.board_serial || "—"}
                                 </td>
                                 <td className="px-3 py-1.5 text-xs font-mono font-medium">{job.job_number}</td>
                                 <td className="px-3 py-1.5">
                                   <Badge variant="secondary" className={`text-[10px] ${statusColors[job.status] || ""}`}>
                                     {jobStatusLabels[job.status] || job.status}
                                   </Badge>
                                 </td>
                                 <td className="px-3 py-1.5 text-xs">{(job as any).charge_type || "—"}</td>
                                 <td className="px-3 py-1.5 text-xs text-right font-mono">{(job as any).service_charge ? Number((job as any).service_charge).toLocaleString() : "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-mono space-y-1">
                        {group.factory_challan_number && <p className="font-semibold">{group.factory_challan_number}</p>}
                        {group.jobs.map(j => (
                          <p key={j.id} className="text-muted-foreground opacity-70">{j.job_number}</p>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs"
                        onClick={() => handleGroupStatusUpdate(group)}
                      >
                        Change Status
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y rounded-lg border bg-card">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : paginatedGroups.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No jobs found</div>
          ) : (
            paginatedGroups.map((group) => (
              <div key={group.key} className={`p-4 space-y-3 ${rowBgColors[getGroupStatus(group.jobs)] || ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 text-sm min-w-0">
                    <p className="font-semibold text-foreground truncate">{group.customer_name}</p>
                    {group.company_name && <p className="text-xs text-muted-foreground">{group.company_name}</p>}
                    {group.customer_mobile && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" /> {group.customer_mobile}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">{group.job_date}</p>
                    {group.factory_challan_number && (
                      <p className="text-xs font-mono font-medium mt-0.5">{group.factory_challan_number}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  {group.jobs.map((job) => (
                    <div
                      key={job.id}
                      className="rounded-md border bg-card/80 p-3 space-y-1.5 cursor-pointer active:scale-[0.98] transition-transform"
                      onClick={() => navigate(`/job/${job.id}`)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold">{job.job_number}</span>
                        <Badge variant="secondary" className={`text-[10px] ${statusColors[job.status] || ""}`}>
                          {jobStatusLabels[job.status] || job.status}
                        </Badge>
                      </div>
                       <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Board:</span> {job.board_name}</p>
                       {job.board_serial && (
                         <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Board No:</span> {job.board_serial}</p>
                       )}
                       <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Charge:</span> {(job as any).charge_type || "—"} | <span className="font-medium text-foreground">Service:</span> {(job as any).service_charge ? Number((job as any).service_charge).toLocaleString() : "—"}</p>
                    </div>
                  ))}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1 text-xs"
                  onClick={() => handleGroupStatusUpdate(group)}
                >
                  Change Status <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Showing {paginatedGroups.length > 0 ? (perPage === "all" ? 1 : (currentPage - 1) * parseInt(perPage) + 1) : 0} to{" "}
            {perPage === "all" ? totalGroups : Math.min(currentPage * parseInt(perPage), totalGroups)} of {totalGroups} entries
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                &lt;
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                .map((p, i, arr) => (
                  <span key={p}>
                    {i > 0 && arr[i - 1] !== p - 1 && <span className="px-1 text-muted-foreground">…</span>}
                    <Button
                      variant={p === currentPage ? "default" : "outline"}
                      size="sm"
                      className="min-w-[32px]"
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </Button>
                  </span>
                ))}
              <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                &gt;
              </Button>
            </div>
          )}
        </div>
        <CompletionWizard
          open={wizardOpen}
          onOpenChange={setWizardOpen}
          jobs={wizardJobs}
          onCompleted={fetchJobs}
        />
        <DeliveryWizard
          open={deliveryWizardOpen}
          onOpenChange={setDeliveryWizardOpen}
          jobs={deliveryWizardJobs}
          onCompleted={fetchJobs}
        />
      </div>
    </AppLayout>
  );
}
