# Paropkar in Figma: every page, on one system

Status: every page is drawn in Figma and ready for review. Only the UPI QR code is missing.
Figma: https://www.figma.com/design/cxaXNKEpsezHBKlOEAGQBY

Lines marked **(call)** were decided by Claude, not by Aniruddh. Change any of them.

## Why

The landing page and the Learn section are built. 12 of the 14 feature cards have no page. Aniruddh wants each page designed in Figma first, so that Claude Code builds from a design and does not drift from the project's principles. The site is for enrolled students on all five BIT campuses, is open source, and should feel as clear as an Apple product.

## Goals

- Every page and feature exists in Figma, desktop and phone, with its empty state.
- A new page is assembled from existing parts, not invented.
- A builder can code any page from its frame and the note beside it.

## Non-goals

- Changing the look. Ink, paper, marigold, jade and IBM Plex stay.
- Light theme.
- Writing application code.
- A full admin area. Maintainers get one page, "To check".

This would be a failure if: features look like separate websites, or students must fill in a lot before a page is useful.

## Decided by Aniruddh

- The landing page is the dashboard after sign-in. The bento is the menu.
- Cards show live information after sign-in, and an "All tools" button on every page opens the same bento.
- System first, then pages in batches, then a tidy-up pass. Existing pages are imported and designed over.
- Mess Feed follows https://messfeed.xyz (made by a friend), in Paropkar's type and colours.
- The five campuses are separate spaces. Shared: syllabuses, question papers, and one list of class dates, exams and holidays.
- Every hostel has its own mess menu. It repeats every week until someone changes it.
- Students pick their hostel in their campus profile.
- Notes are kept per campus, because they depend on the professor. PYQs are shared, because all campuses sit the same exam.
- 75% attendance is the rule on all five campuses.
- Reminders are sent by the website through the browser, not by email.
- Classes in the timetable can be dragged to another time or day.
- Anyone can update the shared exam and holiday list.
- Students can delete their own notes and PYQs, in case they uploaded the wrong file.
- Students post events straight away; a maintainer checks them.
- Running costs shows a money jar that fills as payments are added, what is needed for what, and where the money went. Aniruddh supplies the UPI QR at the end.

### Hostels

Hostels have plain numbers, not names, and Mesra does not number girls' hostels separately.

| Campus | Hostels | Source |
|---|---|---|
| Mesra | Hostel 1 to Hostel 14 | bitmesra.ac.in, list of wardens |
| Patna | Hostel 1 to Hostel 4 | Naming from Aniruddh; the count is from Wikipedia, to confirm |
| Deoghar | Boys' Hostel 1, Boys' Hostel 2, Girls' Hostel | Aniruddh |
| Jaipur, Noida | none | Aniruddh, to confirm |

`src/lib/campus.ts` still lists Mesra as 11 boys' and 3 girls' hostels and Patna as "Boys' Hostel 1" and so on. Change it to match before students start saving a hostel, because the ids are stored. Lalpur (Ranchi) is left out, as decided by Aniruddh.

Students at a campus without hostels, and anyone who picks "I live off campus", do not see Mess Feed. Today's classes lead Campus Life on their home page instead. **(call)**

### What each campus sees

| Shared by all five | Own campus only |
|---|---|
| Syllabuses, PYQs, class dates, exams, holidays | Notes, Guides, Mess, Timetable, Attendance, Library, Events and fests, Doubt Wall, Advice, Marketplace, Portfolio Hub, Requests for notes, Updates |

- Campus is chosen once at first sign-in and changed only in Profile.
- Notes and Guides show only your campus, with no campus switch. Today the site lists all campuses together, so this is a change in the code.
- Notes get an optional "Professor" field. **(call)**
- The Events card on the landing page should say "on your campus", not "across all five campuses".

## Approaches considered

| Approach | Trade-off | Result |
|---|---|---|
| System first, then batches | First finished page takes longer; pages stay consistent | **Picked** |
| Pages first, tidy later | Screens sooner, but features drift apart | Only its tidy-up pass is kept |
| Import live pages, design over them | Exact match, messy layers, no help for missing features | Used for the pages that already exist |

## Principles, as rules

1. **One marigold button per screen.** It is the main action. Everything else is quiet.
2. **Answer first, ask later.** The top of a page shows the thing the student came for: tonight's dinner, the next class, the days left on a book.
3. **Use what we know.** Campus, branch and semester come from the profile. Forms arrive filled in where possible.
4. **Same place, same meaning.** Title, filters, content and main action never move between features.
5. **Undo instead of "Are you sure?"** Confirm only when something is deleted for good: an account or an uploaded file.
6. **Forms open over the page:** a dialog on desktop, a bottom sheet on phones.
7. **Tap targets are at least 44px.** Text contrast is at least 4.5:1. Colour is never the only signal.
8. **Say plainly what is public.** Every form that posts says who will see it.

## System

Taken from `src/app/globals.css` and the existing components, using the same names.

- **Colour:** ink, ink-2, paper, marigold, marigold-hover, jade, ink-soft, line. Marigold is Academics, Community and every main action. Jade is Campus Life and "done".
- **Type:** Plex Mono for headings, codes and buttons; Plex Sans for reading; Plex Sans Devanagari for परोपकार. Sizes: big, heading, body, small.
- **Shape:** 1180 content width, 16 radius on cards, 10 on buttons, 12 gap in the bento.
- **Frames:** 1440 desktop, 390 phone.
- **Components:** Nav, All tools overlay, Button, Bento card (live, not set up, coming soon), Page head, Crumbs, Tabs, Filter pills, Day strip, List row, Vote box, Tag, Field, Select, Dialog and Sheet, Empty state, Notice with Undo, Skeleton, Footer.

For the code: cards ask for Plex Sans at weight 600, but `layout.tsx` loads only 400 and 500, so browsers fake the bold. Load 600.

### Four page types

| Type | Layout | Used by |
|---|---|---|
| Browse | Head, main action, filters, list | Events, Doubt Wall, Advice, Marketplace, Portfolio Hub, Requests, Updates, Survival Guides |
| Read | Crumbs, one item, its replies or actions | One event, doubt, advice post, listing, portfolio, guide |
| Tracker | Today's answer on top, the full view below | Mess, Timetable, Attendance, Library, Semester Timeline |
| Form | Dialog or sheet, one column, one button | Every add, post and edit |

## Pages

### Batch 1: system and home

- **Home, signed out.** As it is today, plus the All tools button.
- **Home, signed in.** Greeting with campus, branch and semester; one line with the newest update; then the bento with live cards. The hero and campus strip are not shown. A tool that needs setting up says so on its card ("Add your timetable").
- **All tools.** The bento in compact form with one search field for tools, subject names and course codes. **(call)**
- **Nav.** Brand, All tools, GitHub, account. On phones GitHub moves into the account menu. **(call)**

### Batch 2: Learn and account

- **Imported and refined:** branches, semesters, subjects, subject page (Syllabus, Notes, PYQs), upload dialog in all its states, sign in, link sent, sign-in error, welcome, privacy.
- **Learn opens on your own semester** when signed in, with a link to all branches. **(call)**
- **Deleting a file.** On your own notes, PYQs and guide files, a bin replaces the report flag. It asks first, then removes the file and its upvotes for every campus. Other people's wrong files are reported; three reports hide a file until a maintainer checks it. Matches `DeleteUpload.tsx`.
- **Subject page gets a fourth tab, Guide.** Survival Guides and uploaded "study guide" PDFs become one thing: best resources, common mistakes, how it is marked, plus files. The Survival Guides card lists guides for your semester. **(call)**
- **Profile (new).** Name, campus, hostel, branch, batch, reminders, my uploads with delete, sign out, delete account. The welcome page already promises these can be changed later.
- **All semesters (new).** One page in place of the branch list and the semester list. **(call)**
- **Not found (new).**

### Batch 3: campus tools

- **Mess Feed.** See below.
- **Timetable.** The next class on top. Desktop: week grid, Monday to Saturday. Phone: day strip and that day's classes. Drag a class to move it, its bottom edge to change its length, or an empty slot to add one; on phones, press and hold. A move applies every week, with "Just this week" and Undo in the notice. **(call)** Adding a class offers your semester's subjects first. On the first visit, a timetable already made by a classmate (same campus, branch and semester) can be copied. **(call)**
- **Attendance.** The subject that most needs you, next to today's classes with Present, Absent and Cancelled. Below, each subject with its percentage and "can miss 2" or "attend the next 3". The target is 75%. Counts can be corrected by hand. Only the student can see it.
- **Library Deadlines.** Days left on the next book, with Returned and Renewed, then the rest in order. Typed in by the student. Browser reminders 3 days and 1 day before, asked for after the first book is added. iPhones need Paropkar on the Home Screen first.
- **Semester Timeline.** Countdown to the next exam, the 16 weeks, then dates by month, with Everything, Exams and Holidays filters. The dates are under "Real dates" below. One list for all campuses, but a change can be for one campus only, because the notices let off-campus centres swap regional holidays and move clashing quizzes. Any signed-in student can update it with a link to the college notice. The change shows at once as "Not checked yet". **(call)**
- **Events & Hackathons.** Your campus's events, browse by type, read, add an event. Any signed-in student can add one; it shows at once as "Not checked yet" until a maintainer approves or hides it. Registering opens the organiser's own link. **(call)**

### Batch 4: community

- **Doubt Wall.** Browse by subject, open or solved; read with replies; ask. Other students never see the author. Maintainers can look it up if a post is reported, and the form says so.
- **Things I Wish Someone Told Me.** Browse by topic, read, write, with or without your name.
- **Marketplace.** Your campus only; listing with photos, price and condition; sell; mark as sold. Buyers contact the seller by a method the seller picks, shown to signed-in students only. No chat, no payments. **(call)**
- **Portfolio Hub.** Share a resume PDF or link for feedback, name hidden unless you turn it on. The form reminds you to remove phone number and address.
- **Resource Requests.** Ask for a file; "I have it" opens the upload dialog already filled in.
- **Updates.** Announcements for your campus, or for all five. Only maintainers post.
- **Running costs.** A jar of 48 coins, one coin being 1/48 of the year's target. The cost list shows what each amount pays for, and a public ledger shows every payment in and out, with receipts. New coins drop in when a maintainer adds a payment; a personal UPI account can't do this automatically. In the jar = came in - paid out. **(call)**
- **To check (maintainers).** Payments to match, new dates and events, and reported posts. **(call)**
- **Account menu, search results, signed-out personal tools.** Added in the tidy-up pass.

Then a tidy-up pass over every page: names, spacing, states, contrast, unused parts.

## Mess Feed

What we keep from messfeed.xyz: a short set-up it remembers, a day strip with today marked, one card per meal with its timings, dishes as chips, an "Up next" tag, favourite dishes highlighted, and "report a wrong menu".

| | MessFeed | Paropkar |
|---|---|---|
| Set-up | Hostel, then mess | Campus and hostel come from the profile, so there is no set-up |
| Days | A scrolling strip of dates, last month to next | This week, Monday to Sunday, because the menu repeats weekly |
| First thing you see | Welcome card, then four equal meal cards | The meal being served now or next, large; the other meals below it |
| Selected day | White tile | Marigold tile, ink text |
| Weekend | Red labels | Same quiet colour as other days |
| Meal icons | Grey circle | Jade on ink, as in the Campus Life cards |
| Headings | Sans | Plex Mono |
| Ratings | None seen | Thumbs up or down per meal, as the landing page promises **(call)** |
| Calorie tracking | Yes | Left out: nobody has the data **(call)** |
| Theme and sync buttons | Yes | Left out |

Extra screens: pick your hostel, no menu yet (anyone who eats there can add the first one), report a wrong menu, edit the menu (the student who added it, or a maintainer), save for every week or just one day, signed out (Mesra, Deoghar and Patna only). **(call)**

A small credit, "Inspired by MessFeed", links to the friend's site. Nothing is copied from it: the bowl illustration and wording are his. **(call)**

## Figma file

Pages: Start here, System, Home, Learn and account, Campus tools, Community, Live reference.

Beside each page frame is a short note for the builder: its web address, its page type, where the data comes from, its states, and what must not change. Component names match the code.

Exam and holiday dates are real. Other sample content is made up. No real professors, students or phone numbers.

## Left to the builder

Database tables for new features, exact motion, and how live cards load their data.

## Real dates

### Spring 2027, undergraduate

From the academic calendar, APO/2026-27/31, 6 November 2026.

| What | From | To | Days |
|---|---|---|---|
| Course registration on ERP, all except 2nd semester | 2026-12-15 | 2027-01-03 | Tue to Sun |
| Course registration on ERP, 2nd semester | 2026-12-26 | 2027-01-03 | Sat to Sun |
| Classes begin | 2027-01-05 | 2027-01-05 | Tue |
| First quiz | 2027-02-02 | 2027-02-09 | Tue to Tue |
| Mid-sem exams | 2027-02-23 | 2027-03-02 | Tue to Tue |
| Assignment or second quiz | 2027-04-01 | 2027-04-08 | Thu to Thu |
| Last day of classes | 2027-04-22 | 2027-04-22 | Thu |
| Preparatory leave | 2027-04-23 | 2027-04-26 | Fri to Mon |
| Attendance shortage lists go up | 2027-04-23 | 2027-04-23 | Fri |
| End-sem exams | 2027-04-27 | 2027-05-06 | Tue to Thu |
| Answer scripts shown, on or before | 2027-05-10 | 2027-05-10 | Mon |
| End-sem results | 2027-05-17 | 2027-05-17 | Mon |
| Make-up exam registration | 2027-05-19 | 2027-05-21 | Wed to Fri |
| Make-up exams | 2027-05-24 | 2027-05-28 | Mon to Fri |
| Make-up answer scripts shown, on or before | 2027-06-01 | 2027-06-01 | Tue |
| Make-up results | 2027-06-05 | 2027-06-05 | Sat |
| Annual Sports Meet, Mesra only | 2027-01-30 | 2027-02-01 | Sat to Mon |
| Chetan Devraj cricket tournament, Mesra only | 2027-02-11 | 2027-02-15 | Thu to Mon |
| BITOTSAV, Mesra only | 2027-03-26 | 2027-03-28 | Fri to Sun |

- If something is due to begin on a holiday, it begins on the next working day. End-sem results fall on Eid-ul-Zoha, so they may come on 18 May.
- Classes resume the day after a programme's mid-sems end.
- Off-campus centres may move a quiz that clashes with their own holidays.
- The notice gives no hour-by-hour exam schedule.

### Holidays, 2027

From the list of holidays, Notice 30, 16 December 2026.

| Holiday | From | To | Days |
|---|---|---|---|
| New Year's Day | 2027-01-01 | 2027-01-01 | Fri |
| Sohrai * | 2027-01-12 | 2027-01-12 | Tue |
| Makar Sankranti | 2027-01-14 | 2027-01-14 | Thu |
| Republic Day | 2027-01-26 | 2027-01-26 | Tue |
| Basant Panchami | 2027-02-11 | 2027-02-11 | Thu |
| Maha Shivaratri | 2027-03-06 | 2027-03-06 | Sat |
| Eid-ul-Fitr | 2027-03-10 | 2027-03-10 | Wed |
| Holi | 2027-03-22 | 2027-03-23 | Mon to Tue |
| Good Friday | 2027-03-26 | 2027-03-26 | Fri |
| Sarhul | 2027-04-09 | 2027-04-09 | Fri |
| Dr. B. R. Ambedkar Jayanti | 2027-04-14 | 2027-04-14 | Wed |
| Rama Navami | 2027-04-15 | 2027-04-15 | Thu |
| Mahavir Jayanti | 2027-04-19 | 2027-04-19 | Mon |
| Eid-ul-Zoha | 2027-05-17 | 2027-05-17 | Mon |
| Buddha Purnima | 2027-05-20 | 2027-05-20 | Thu |
| Muharram | 2027-06-16 | 2027-06-16 | Wed |
| Rath Yatra | 2027-07-05 | 2027-07-05 | Mon |
| Independence Day / Id-e-Milad-un-Nabi | 2027-08-15 | 2027-08-15 | Sun |
| Raksha Bandhan * | 2027-08-17 | 2027-08-17 | Tue |
| Janmashtami | 2027-08-25 | 2027-08-25 | Wed |
| Karma Puja | 2027-09-11 | 2027-09-11 | Sat |
| Vishwakarma Puja * | 2027-09-17 | 2027-09-17 | Fri |
| Gandhi Jayanti | 2027-10-02 | 2027-10-02 | Sat |
| Durga Puja | 2027-10-06 | 2027-10-08 | Wed to Fri |
| Dusshera | 2027-10-09 | 2027-10-09 | Sat |
| Deepawali | 2027-10-29 | 2027-10-29 | Fri |
| Govardhan Puja * | 2027-10-30 | 2027-10-30 | Sat |
| Chhath Puja | 2027-11-04 | 2027-11-05 | Thu to Fri |
| Guru Nanak Jayanti | 2027-11-14 | 2027-11-14 | Sun |
| Birsa Jayanti / Jharkhand Foundation Day | 2027-11-15 | 2027-11-15 | Mon |
| Christmas | 2027-12-25 | 2027-12-25 | Sat |

\* Staff only. Classes run as usual, so never cancel a class for these.

Off-campus centres may swap regional holidays, and a date can change at short notice, for example with the sighting of the moon.

## Before you build

The list is in Figma, on the Start here page. It covers build order, what to collect, what to change in today's code, limits, and what to check before the money jar goes live.
