const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://ljxutpxlywcvkdvaxyqu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqeHV0cHhseXdjdmtkdmF4eXF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxNTIxNDQsImV4cCI6MjA4OTcyODE0NH0.i-PIGHoVeQxmYCPqVa5iXHu_YGjVZ1ZZFjV1Yusawwk';

async function main() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabase
    .from('jobs')
    .select('id, job_number, deleted_at')
    .eq('job_number', 'D2399')
    .maybeSingle();
    
  if (error) console.error(error);
  console.log(JSON.stringify(data));
}
main();
