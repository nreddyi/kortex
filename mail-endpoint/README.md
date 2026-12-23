# Website forms -> Google mail (info@kortexdata.in)

1. Sign in to Google as the account that should send the mail (best: the info@kortexdata.in Google Workspace account).
2. Open https://script.google.com -> New project. Delete the sample code and paste all of `Code.gs`. Save.
3. Deploy -> New deployment -> type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   Click Deploy and **Authorize** (allow "Send email as you").
4. Copy the Web app URL (ends with `/exec`).
5. In `js/main.js`, set `const KX_MAIL_ENDPOINT = 'PASTE_URL_HERE';` then commit and push.

Limits: ~100 emails/day on a free Gmail account, ~1,500/day on Google Workspace.
After editing Code.gs later, use Deploy -> Manage deployments -> Edit -> New version.
