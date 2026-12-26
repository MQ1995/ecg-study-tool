# Report service

The app is a static page, so it cannot hold a GitHub key. This small [Cloudflare Worker](https://developers.cloudflare.com/workers/) receives the text written in the app and opens the issue through a GitHub App that can only manage issues in this repository.

It stores nothing. The IP address is used only to limit repeated reports (3 a minute per person, 10 a minute and 60 a day in total) and is never written in the issue.

## Setup

1. Register a [GitHub App](https://github.com/settings/apps/new) with the webhook off and one repository permission: **Issues, read and write**. Note the App ID, generate a private key and install the app on this repository only.
2. Put the App ID in `wrangler.toml`, then, in this folder:

   ```
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GITHUB_KEY < path/to/private-key.pem
   ```

3. Put the address of the Worker in `POSTA`, in `src/ui.js`, and rebuild the app. If `POSTA` is empty or the service does not answer, the app keeps the text and offers to open the issue from the reader's own GitHub account.

Never commit the private key.
