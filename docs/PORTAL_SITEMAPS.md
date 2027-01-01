# Signed-in site maps, by person

Written 2027-01-01 after a full walk of every signed-in area. Each section says who the person is, where they sign in, where they land, and every page they can reach. Update this when a menu changes.

The one rule behind the staff side: `lib/staff/areas.ts` is the single list of staff pages and who can open each. Change access there, nowhere else. Three things read it:

- the sidebar, so a menu only shows what the role can open
- each area's layout (`lib/staff/guard.tsx`), which shows the "isn't part of your role" card
- `getStaffFor("/area")` in `lib/auth.ts`, which every staff action and data read calls first. This is the real lock: a layout alone does not stop the page or an action under it from running.

A new staff action starts with `await getStaffFor("/its-area")`, never a bare `getStaffUser()`.

## The four sign-in doors

| Door | Who uses it | Where it lands |
| --- | --- | --- |
| `/login` | Forever Forward staff | Case managers: `/travis`. Everyone else: `/dashboard`. A deep link is kept (`?next=`). |
| `/lula/sign-in` | Kids, parents, follow-along adults, LULA educators | Kids: their base. Parents: `/lula/family`. Educators: `/lula/studio`. |
| `/network/<org>/sign-in` | Learners, instructors and admins of a partner site | `/network/<org>/home` |
| `/my/<key>` | Program clients (no password, a private link) | Their own page |

`/sign-in` lists all the doors. Someone who picks the wrong one is told so and pointed to the right one.

## Staff

Every role sees only its own menu. A page outside the role shows "isn't part of your role" with a way home.

| Menu group | Page | Admin | Case manager | Sales lead | Event coordinator | Technician |
| --- | --- | :-: | :-: | :-: | :-: | :-: |
| | Home `/dashboard` | ✓ | | ✓ | ✓ | ✓ |
| | My cases `/travis` | ✓ | ✓ (home) | | | |
| People | Leads `/leads` | ✓ | ✓ | ✓ | | |
| People | Participants `/program-management/participants` | ✓ | ✓ | | | |
| People | Cohorts `/program-management/cohorts` | ✓ | ✓ | | | |
| People | Program requests `/program-requests` | ✓ | ✓ | | | |
| People | Teen waiting list `/teen-waitlist` | ✓ | ✓ | | | |
| LULA | LULA desk `/learning-network/lula` | ✓ | ✓ | | | |
| LULA | Tutoring `/learning-network/lula/tutoring` | ✓ | ✓ | | | |
| LULA | Rewards `/learning-network/lula/rewards` | ✓ | ✓ | | | |
| Learning Network | Partner sites `/learning-network` | ✓ | ✓ | | | |
| Learning Network | Requests to join `/learning-network/requests` | ✓ | ✓ | | | |
| Learning Network | Outcomes `/learning-network/outcomes` | ✓ | ✓ | | | |
| Business | IT service clients `/clients` | ✓ | | ✓ | | |
| Business | Billing `/billing` | ✓ | | ✓ | | |
| Business | Sign-up numbers `/signups` | ✓ | | ✓ | | |
| Giving and events | Donations `/donations` | ✓ | | | | |
| Giving and events | Events `/events-admin` | ✓ | | | ✓ | |
| (user menu) | Settings and team `/settings` | ✓ | ✓ | ✓ | ✓ | ✓ |

Tab rows inside an area:

- LULA: Review desk, Tutoring and pay, Rewards and book reports
- Learning Network: Partner sites, Requests to join, Outcomes, Step feedback, Lesson versions, Scene gallery, Error log
- Programs: Overview, Participants, Cohorts

Staff home (`/dashboard`) shows "Waiting on you" first: counts of things that need an answer, only for the areas that role can open.

Pages that work but are not in the menu (open by address, still checked by role): Documents `/documents`, Emails `/emails`, Resources `/resources`, Workforce `/workforce`, Blog `/blog-manager`, Reports `/reports`, Old portal courses `/courses`.

## LULA parent or guardian

Signs in at `/lula/sign-in`, lands on `/lula/family`.

Menu: My family, Tracks, Educators, How LULA works.

- `/lula/family` – one page, pick a child at the top. Tabs per child: Home, Learning, Rewards, Safety, Grown-ups, Settings. The address keeps the child and tab (`?kid=2&tab=learning`), so a refresh or a saved link comes back to the same place.
- `/lula/family/tracks` – every daily track, and how each kid is doing. Little kids only see what's picked here
- `/lula/family/tracks/<track>` – give a track, follow progress, all 36 weeks
- `/lula/family/tracks/<track>/<week>` – help for the parent: refresher, stuck, no-screen, extra problems
- `/lula/educators`, `/lula/educators/<name>` – tutors for older kids
- `/lula/little/teachers`, `/lula/little/teachers/<name>` – teachers for Littles (linked both ways with the page above)
- `/lula/rewards`, `/lula/little/rewards` – what the kids can earn
- `/lula/courses/<course>` – a course outline, with "My family" as the way back
- `/lula/grown-ups` – how LULA works

Kids' pages (base, arcade, games) send a parent back to My family.

## Follow-along adult (grandparent, aunt, mentor)

Same door and same page as a parent. They see Home, Learning and Grown-ups for the child they were invited to. They do not see Rewards, Safety or Settings.

## LULA educator

Signs in at `/lula/sign-in`, lands on `/lula/studio`.

Menu: Today, Students, Lessons, Hours, Post, My page. Plus "My family" if they are also a parent, and "See what kids see".

- `/lula/studio` – Today: sessions to confirm, what is coming up, what they have done
- `/lula/studio/students`, `/lula/studio/students/<kid>` – the kids they tutor and each one's record
- `/lula/studio/lessons`, `/lula/studio/course` – lessons and courses they build
- `/lula/studio/hours`, `/lula/studio/hours/receipt/<id>` – hours, month-end pay or give back, receipts
- `/lula/studio/post` – posts and videos for review
- `/lula/studio/me` – public page and password

On a kids' page an educator gets a gold "My studio" button to come back. A studio page that is not open to them yet explains why.

## LULA kid

Not part of this round; listed so the whole picture is here. Lands on their base (`/lula/base`, or `/lula/little` for Littles). `/lula/me` is their own record.

## Learning Network: learner

Signs in at `/network/<org>/sign-in`.

Menu: Home, Discussions, Calendar, Courses.

- `/home` – the wall, My learning, Coming up
- `/discussions`, `/discussions/<post>`
- `/calendar`
- `/courses`, `/courses/<offering>`
- `/learn/<enrollment>`, plus `/journal` and `/practice`
- `/profile` – My settings
- `/travis` – ask Travis

## Learning Network: instructor

Everything a learner has, plus Manage.

- Classes `/manage/classes` → a class → a learner
- Courses `/manage/courses`, Lesson library `/manage/lessons`, course guide
- Headsets `/manage/headsets` (only where headsets are on)
- Start here `/manage/start` – admin-only steps say "An admin does this"

## Learning Network: partner admin

Everything an instructor has, plus:

- Members `/manage/members`
- Organization: Overview `/manage`, Start here, Outcomes, Flagged posts `/manage/reports`, Sponsors, Site & branding `/manage/settings`

Forever Forward staff whose role includes the Learning Network (admin, case manager) act as an admin on every partner site. Other staff roles do not.

## Program client

No password. A private link opens `/my/<key>`: their intake, booking, reminders and Travis. A lost link is replaced at `/get-started?for=me`.

## What was cleaned up

Removed
- The old member portal (`/portal/...`). Nobody could reach it; every address already forwarded elsewhere.
- Staff buttons that did nothing: "Run AI Classification" on Leads, and the Refresh, date range and export buttons on Reports. Reports now has one working "Print or save as PDF".
- The second row of tool links on the Partner sites page. The tab row covers them.

Joined up
- One staff menu list instead of a menu that ignored roles.
- The staff home replaces a dashboard that showed everyone the same numbers.
- LULA desk, Tutoring and Rewards are one area with tabs. So are the Learning Network pages, and Programs.

Left for a decision
- Seven working staff pages are out of the menu (listed above). Say which ones should come back, and for whom.
- The technician role has Home and Settings only.
- "Old portal courses" edits courses no learner can open any more. It can be deleted once nothing in it is needed.
