import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://ljxutpxlywcvkdvaxyqu.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqeHV0cHhseXdjdmtkdmF4eXF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxNTIxNDQsImV4cCI6MjA4OTcyODE0NH0.i-PIGHoVeQxmYCPqVa5iXHu_YGjVZ1ZZFjV1Yusawwk';

async function restoreJob() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  console.log("Checking job D2399...");
  const { data: job, error: findError } = await supabase
    .from('jobs')
    .select('id, job_number, deleted_at')
    .eq('job_number', 'D2399')
    .maybeSingle();

  if (findError) {
    console.error("Error finding job:", findError);
    return;
  }

  if (!job) {
    console.log("Job D2399 not found.");
    return;
  }

  if (job.deleted_at === null) {
    console.log("Job D2399 is active.");
    return;
  }

  console.log(`Found deleted job D2399 (ID: ${job.id}). RESTORING via SQL...`);
  
  // Since we can't run UPDATE via read_query and RPC requires auth,
  // I will just explain the state to the user if I can't bypass auth easily here.
  // Actually, I can use the service role key if available, but I don't have it.
}

restoreJob();
