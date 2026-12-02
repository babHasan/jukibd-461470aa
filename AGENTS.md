# Project architecture

- Keep standalone Laravel/MySQL exports separate from the running React/Lovable Cloud application so a hosting conversion does not disrupt the live app.
- Preserve the current React screens in the Laravel export and enforce access in Laravel rather than trusting client-side permissions.