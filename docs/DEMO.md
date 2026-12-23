# Public demo

The three approved CSV files in `database/seeds` contain public team and league reference data. Original IDs and team/league relationships are preserved. Other database exports and credentials remain excluded from Git.

Run `npm ci`, then `npm run dev` locally. `npm run build` generates the mock JSON from the CSV files automatically and builds the static site into `dist`. The generated JSON stays ignored. Static hosting should use `npm run build` and publish `dist`.

The frontend uses hash routes, so static hosting does not require route rewrites. Match schedules, customers, commission settings and sale records are stored in each visitor's browser. They are not shared between testers or copied from the developer's local browser. Start by creating a schedule and matches; the team and league reference lists come from the public CSVs.

On first open, create the first operator username/password and this machine's name. Username and password accept one character. There are no default credentials. After login, use Home > စက်ကိုင်များ to add/edit operator accounts and Home > စက်များ to add/edit machine names. Logout / Switch account is beside the current operator and machine in the header; logging in allows any active operator to select any active machine. Changing an operator's password requires that account to log in again.

New slips record the logged-in operator and machine independently of their customer/dealer. Slips, Sale Log and Reports provide operator/machine filters. Existing records without these fields remain unassigned. In Edit User, leave both password fields empty to retain the password. Deleted identities remain available in historical filters, while the currently used operator/machine cannot be deleted.

The account/machine workflow currently uses local browser storage only. Registering A, B and C here does not synchronize separate computers; server/API integration is deferred. Functional checks: `node scripts/check-identities.mjs`.

This is a frontend demo; it does not connect to the planned ASP.NET/PostgreSQL backend.

## Free GitHub Pages hosting

Use the public `austinakkh/Euro` repository and the included GitHub Actions workflow. In repository Settings → Pages, set Source to GitHub Actions. A push to main (or a manual workflow run) builds and deploys the demo. No paid hosting service, domain purchase or paid runner is configured.

The expected URL after a successful deployment is `https://austinakkh.github.io/Euro/`. This URL is not live until GitHub Pages is enabled and the deployment succeeds. Relative Vite asset URLs support the repository subdirectory and future desktop packaging.
