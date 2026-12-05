# Laravel / MySQL cPanel delivery

- [x] Package the current 55 screens with a standalone Laravel/MySQL backend, without replacing the live Lovable app.
- [x] Generate migrations from the current schema and initial configuration seeds.
- [x] Port login, permissions, job operations, recycle bin, SMS, public tracking, and private uploads.
- [x] Include cPanel installation instructions and migration/import tools.
- [x] Run backend and central-flow screen checks, inspect both archives, and save the downloads to Files.
- [x] Include 32,411 current records in a separate private JSON/MySQL migration archive; exclude credentials and uploaded file contents.
- [x] Resolve three automatic security findings using both assigned-staff and matching-module checks, with administrator access.
- [x] Rebuild the jobs/Recycle Bin MySQL import without fields absent from the base Laravel installation and validate a safe re-import.
- [x] Resolve the Laravel Recycle Bin server error, test all 38 imported deleted records, and provide a cPanel patch.

Deployment acceptance remains with the hosting owner: install dependencies, compile the frontend, reset migrated passwords, transfer uploaded files, and validate the remaining report/payment variations using the included checklist.