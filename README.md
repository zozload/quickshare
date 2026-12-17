# QuickShare — Personal Cloud Clipboard

A static website for saving text, links, notes and codes in Firebase Realtime Database, then accessing them from another device by signing in with the same account.

**Your live site:** https://zozload.github.io/quickshare/

## Files

- `index.html` — page structure
- `style.css` — responsive dark interface
- `app.js` — Firebase Authentication, live database sync, copy and delete actions
- `firebase-config.js` — your Firebase web app configuration
- `database.rules.json` — owner-only database security rules

## 1. Enable Firebase Authentication

1. Open https://console.firebase.google.com/ and select `quickshare-cloud`.
2. Open **Build → Authentication**. Click **Get started** if shown.
3. Open **Sign-in method** (or **Providers**), choose **Email/Password**, enable the Email/Password provider, and save.
4. In Authentication **Settings → Authorized domains**, make sure `zozload.github.io` is listed. Add it if it is missing.

## 2. Create Realtime Database

1. In Firebase, open **Build → Realtime Database**.
2. Click **Create Database** and complete the location/setup prompts. Choose **locked mode** when asked.
3. After the database is created, copy its database URL. It is shown near the top of the Realtime Database page. It may look like `https://PROJECT-ID-default-rtdb.firebaseio.com` or `https://PROJECT-ID.REGION.firebasedatabase.app`.
4. Open `firebase-config.js` and replace this value:

   `PASTE_YOUR_REALTIME_DATABASE_URL_HERE`

   with the exact database URL copied from Firebase. Keep the quotation marks. Do not add a trailing slash.

5. Save `firebase-config.js`.

## 3. Publish the database security rules

1. Open Realtime Database → **Rules** in Firebase.
2. Replace the rules shown there with the complete contents of `database.rules.json` from this project.
3. Click **Publish**.

These rules allow each signed-in account to read and write only its own `/users/<uid>/` data. Do not use public read/write rules such as `.read: true` or `.write: true`.

## 4. Upload the website to GitHub Pages

1. Download and extract the QuickShare project ZIP.
2. Open https://github.com/zozload/quickshare
3. Click **Add file → Upload files**.
4. Upload the five project files from the extracted folder: `index.html`, `style.css`, `app.js`, `firebase-config.js`, and `database.rules.json`. You can also upload `README.md`.
5. Scroll down and click **Commit changes**.
6. GitHub Pages will redeploy automatically. Wait until the latest deployment in the repository's **Actions** tab is successful.

The files must be in the repository root, not inside an extra `quickshare-project` subfolder. Keep the existing Pages source set to branch `main`, folder `/ (root)`.

## 5. First use

1. Open https://zozload.github.io/quickshare/.
2. Choose **Create account** and register using your email and a strong password.
3. On your phone, open the same website and sign in with the same email and password.
4. Save a text, link or code on one device. It should appear on the other device automatically.
5. Press **Copy** on the device where you need the text.

You only need to create the account once. Use **Sign in** on all your other devices. Do not create a separate account for each device.

## Notes about security

- The Firebase web configuration is designed to be included in a browser app. The API key is not a password or a database access rule.
- Authentication and the Realtime Database security rules protect saved clipboard contents.
- Anyone can view the public website source on GitHub, but only an authenticated user can read/write that user's own database path under these rules.
- Use a strong, unique password. Do not save highly sensitive secrets such as passwords, bank PINs or recovery codes in a clipboard website.

## Troubleshooting

- **Email/password sign-in not enabled:** enable Email/Password under Firebase Authentication → Sign-in method.
- **Unauthorized domain:** add `zozload.github.io` under Firebase Authentication → Settings → Authorized domains.
- **Database setup needed:** check that `databaseURL` in `firebase-config.js` is the exact URL shown in the Realtime Database console, then upload the updated file again.
- **Permission denied:** publish the contents of `database.rules.json` in Realtime Database → Rules.
- **Old version still showing:** hard-refresh the page (Ctrl+F5 on Windows) or open it in a private/incognito tab after GitHub Pages finishes deploying.
