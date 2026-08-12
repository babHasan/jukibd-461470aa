import { supabase } from "./src/integrations/supabase/client";

async function restoreJob() {
  console.log("Starting restoration for D2399...");
  
  // First, check if the job exists and its deleted_at status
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
    console.log("Job D2399 not found at all.");
    return;
  }

  if (job.deleted_at === null) {
    console.log("Job D2399 is already active (deleted_at is null).");
    return;
  }

  console.log(`Found job D2399 (ID: ${job.id}) deleted at ${job.deleted_at}. Attempting restore via RPC...`);

  // Use the restore_deleted_row RPC
  const { error: restoreError } = await supabase.rpc('restore_deleted_row', {
    _table: 'jobs',
    _id: job.id
  });

  if (restoreError) {
    console.error("Restore RPC failed:", restoreError);
  } else {
    console.log("Job D2399 restored successfully!");
  }
}

restoreJob();
