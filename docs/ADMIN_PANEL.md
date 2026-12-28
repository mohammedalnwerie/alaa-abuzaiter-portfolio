# Admin panel

Address: `/admin` on the site (`/alaa-abuzaiter-portfolio/admin` on GitHub Pages). It is not linked and is `noindex`; access is decided by the database, not by hiding the page.

## How it works

1. The panel (`src/admin`) edits **drafts** in Supabase, saved about a second after typing stops. Visitors never see drafts.
2. **Preview** is the site's own pages (`src/views`) rendered with the drafts inside an iframe (`/admin/preview`).
3. **Publish** checks required fields, lists the changes, then `publish_content()` stores a snapshot in `releases` and copies it to `live`.
4. The `publish-site` edge function starts the GitHub Pages workflow. The workflow runs `scripts/pull_content.js` (copies `live` and its photos into the site), builds, and prints new CV PDFs.
5. The panel polls `version.json` and says when the release is on the site (two to three minutes).

The public site stays fully static: if Supabase is down or paused, the site keeps working and only the panel stops. If the content cannot be loaded during a build, the build stops and the current site stays up.

Sections never edited in the panel use the defaults in `src/content/*.ts`. Once a section is published from the panel, changes to its default file no longer show.

## Setup

- **Database:** Supabase project `abuzaiter-portfolio`; schema in `supabase/migrations`.
- **Add an admin:** in the dashboard, Authentication > Users > Add user (tick *Auto Confirm User*), then in the SQL editor: `insert into private.admins (email) values ('name@example.com');` (lower case). Remove access by deleting that row.
- **Turn off sign-ups:** Authentication > Sign In / Providers > disable *Allow new users to sign up*. (Other accounts could not edit anyway.)
- **Publish button:** a GitHub fine-grained token for this repository only, with *Actions: read and write*, saved as the edge function secret `GITHUB_TOKEN`. Without it, a published release reaches the site with the daily rebuild (03:23 UTC) or a manual run of the workflow.
- The address and publishable key in `src/lib/supabase-config.json` are public by design; row level security protects the data. Never put a secret key in the repository.

## Limits

- Panel controls sizes in three steps, so the hierarchy holds and text stays at 14px or more.
- Research areas can be edited, not added or removed: page layout and the linked order depend on the six.
- A restore replaces unpublished drafts; the panel warns first.
- GitHub pauses scheduled workflows after 60 days without repository activity, and free Supabase projects pause after about a week without use. Either is resumed from its dashboard.
- Fixed interface wording (menus, page intros) lives in the code.
