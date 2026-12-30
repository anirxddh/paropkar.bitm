<div align="center">
  <h1>Paropkar · परोपकार</h1>
  <p>Notes, PYQs, syllabi and everyday campus tools for all five BIT Mesra campuses, built and run by students.</p>
  <p>
    <a href="#getting-started">Getting Started</a> •
    <a href="#contributing">Contributing</a> •
    <a href="https://github.com/anirxddh/paropkar.bitm/issues">Report a Problem</a>
  </p>
</div>

<br>

<div align="center">
  <img src="./docs/images/landing.jpg" width="900px" alt="Paropkar landing page" />
</div>

<br>

## Table of Contents

- [About](#about)
- [Progress So Far](#progress-so-far)
- [What's Left to Build](#whats-left-to-build)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Contributing](#contributing)
- [Help Wanted From Each Campus](#help-wanted-from-each-campus)
- [Privacy](#privacy)
- [License](#license)

<br>

## About

Paropkar means doing good for someone who can't pay you back.

At BIT Mesra, notes and past papers live in scattered WhatsApp groups, and every batch starts the search again. Paropkar keeps them in one place, for Mesra, Deoghar, Jaipur, Noida and Patna, and adds the small tools a student needs through the semester.

Three ideas guide the project:

- **Open to browse.** Anyone can read and download. Signing in with a `@bitmesra.ac.in` email is only needed to share something or to keep your own data.

- **Close to free to run.** Everything is chosen to stay within free plans, so the site doesn't depend on anyone paying for it.

- **Easy to hand over.** Students graduate. The code is kept simple so that the next batch can look after it.

This is an independent, student-run project. It is not officially affiliated with BIT Mesra.

<br>

## Progress So Far

The site is still being built and isn't online yet. These parts work today:

| Feature               | What it does                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| **Notes and PYQs**    | Share, download, upvote and report files, sorted by branch, semester and subject                    |
| **Syllabus**          | Modules, books and course outcomes for each subject, from the official curriculum books             |
| **Semester Timeline** | Countdown to the next exam, with class dates, exams and holidays. Students can correct a wrong date |
| **Timetable**         | Your week, your next class, and a copy of a classmate's timetable if they've shared one             |
| **Attendance**        | Mark each class with one tap, and see how many you can still miss while staying at 75%              |
| **Library Deadlines** | The books you have out, and how many days are left on each one                                       |
| **Accounts**          | Sign in with Google or an email link, for college emails only, with a profile you can delete        |

<br>

<div align="center">
  <img src="./docs/images/timetable.jpg" width="900px" alt="Timetable page with a made-up week of classes" />
  <p><em>Timetable, shown with made-up classes</em></p>
</div>

<br>

## What's Left to Build

### Next

- [ ] **Mess Feed**: this week's menu and timings, rated by the students eating it
- [ ] **Events and Hackathons**: every fest, workshop and hackathon on your campus
- [ ] **Signed-in home page**: today's classes, meals and dates at a glance

### After that

- [ ] **Survival Guides**: how to pass a subject, from someone who just did
- [ ] **Doubt Wall**: ask a question without your name on it
- [ ] **Things I Wish Someone Told Me**: advice from seniors
- [ ] **Marketplace**: buy and sell within your campus
- [ ] **Portfolio Hub**: feedback on your resume
- [ ] **Resource Requests**: ask for a file you can't find
- [ ] **Updates**: announcements for your campus
- [ ] **Running Costs**: what the site costs, and who helped pay for it

### Further ahead

- [ ] **Lost and Found**
- [ ] **Rides**: share a cab to the station or airport
- [ ] **Grade Calculator**: the marks you still need for each grade
- [ ] **Exam Mode**: your next paper and what to solve before it
- [ ] **Important Numbers**: helplines and campus contacts that open without a signal
- [ ] **Reminders** in the browser, starting with library books

### Not planned

Professor ratings, group chat and an AI chatbot are left out on purpose. The reasons are in the [design notes](./docs/superpowers/specs/2026-12-29-figma-pages-design.md).

<br>

## Tech Stack

| Layer                 | Technologies                                             |
| --------------------- | -------------------------------------------------------- |
| Website               | Next.js 16 (App Router), React 19, TypeScript            |
| Styling               | Tailwind CSS 4, Lucide icons                             |
| Accounts and database | Supabase (Postgres, with access rules on every table)    |
| File storage          | Backblaze B2                                             |
| Design                | [Figma](https://www.figma.com/design/cxaXNKEpsezHBKlOEAGQBY/Paropkar.BITM-Website-Design) |

<br>

## Project Structure

```
paropkar.bitm/
├── docs/                     # Design notes and README images
├── public/                   # Images served by the site
├── scripts/
│   ├── parse-syllabus.py     # Turns a curriculum book (PDF) into syllabus data
│   └── setup-storage.mjs     # Sets up the file storage bucket, once
├── src/
│   ├── app/                  # Pages, one folder per address
│   ├── components/           # Parts of each page, grouped by feature
│   │   └── ui/               # Shared buttons, fields, sheets and notices
│   ├── data/
│   │   ├── calendar.ts       # Semester dates, exams and holidays
│   │   ├── curriculum.ts     # Subjects in each branch and semester
│   │   └── syllabus/         # Syllabus of each subject
│   └── lib/                  # The working behind each feature
└── supabase/
    └── migrations/           # Database tables and rules, in order
```

<br>

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 24 or newer
- [Git](https://git-scm.com/)
- A free [Supabase](https://supabase.com/) project
- A free [Backblaze B2](https://www.backblaze.com/cloud-storage) bucket, only if you're working on uploads

### 1. Get the code

```bash
git clone https://github.com/anirxddh/paropkar.bitm.git
cd paropkar.bitm
npm install
```

### 2. Set up the database

In your own Supabase project, open the SQL Editor. Run each file in [`supabase/migrations/`](./supabase/migrations/) one at a time, in the order of their names.

Then, under Authentication, add this redirect URL:

```
http://localhost:3000/auth/callback
```

To sign in with Google, turn on the Google provider and follow the steps shown there. Email links work too, but Supabase's built-in email only sends to members of your own Supabase team. Either way, you need a `@bitmesra.ac.in` address.

### 3. Add your keys

Copy `.env.example` to a new file called `.env.local` and fill it in. The comments in it say where to find each value.

| Name                                   | Needed for                 |
| -------------------------------------- | -------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Everything                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everything                 |
| `B2_KEY_ID`, `B2_APPLICATION_KEY`      | Uploading and opening files |
| `B2_BUCKET`, `B2_ENDPOINT`             | Uploading and opening files |

Never commit `.env.local` or share the keys in it.

If you added the Backblaze keys, run this once:

```bash
node --env-file=.env.local scripts/setup-storage.mjs
```

### 4. Start the site

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

<br>

## Contributing

Students from every campus and branch are welcome, and fixing a wrong date or a typo counts.

### Steps

1. **Pick something.** Look through the [issues](https://github.com/anirxddh/paropkar.bitm/issues) or the list above. For anything bigger than a small fix, open an issue first, so two people don't build the same thing.

2. **Fork the repository**, then make a branch in your fork.

   ```bash
   git checkout -b fix-holiday-date
   ```

3. **Make your change.** Keep it to one thing.

4. **Check it.** Both of these should finish without errors.

   ```bash
   npm run lint
   npm run build
   ```

5. **Commit** with a short message that says what changed.

   ```bash
   git commit -m "Fix the date of Holi"
   ```

6. **Push your branch and open a pull request.** Say what changed and why. For a change to a page, add a screenshot from a phone and from a computer.

### Guidelines

- **Follow the Figma file.** Open the matching screen before changing a page. If something isn't drawn there, ask in an issue.

- **Phones first.** Most students will use the site on one.

- **Reuse what's there.** Buttons, fields and sheets are in `src/components/ui/`.

- **Keep comments short.** One or two lines on why, for someone from another campus reading it next year.

- **Never edit an old migration.** Add a new file, and give every new table its own access rules.

- **Don't add real people's details.** No names, phone numbers or roll numbers in code, sample data or screenshots.

- **Check for paid services.** If your idea needs one, raise it in an issue first.

### No code needed

| To fix or add             | Edit this file                                                      |
| ------------------------- | ------------------------------------------------------------------- |
| An exam date or a holiday | [`src/data/calendar.ts`](./src/data/calendar.ts)                    |
| A subject in a semester   | [`src/data/curriculum.ts`](./src/data/curriculum.ts)                |
| A hostel's name           | [`src/lib/campus.ts`](./src/lib/campus.ts)                          |

You can edit these on GitHub itself: open the file, choose the pencil icon, and GitHub will guide you to a pull request.

<br>

## Help Wanted From Each Campus

Some things only a student there can tell us:

- **Curriculum books** for CSE, EEE and Mechanical. Only ECE is complete. The other branches have just the common first year.

- **Mess menus and timings** for each campus that has a mess.

- **The number of hostels at Patna**, which isn't confirmed yet.

- **Regional holidays** that differ from the main list.

If you can help with any of these, [open an issue](https://github.com/anirxddh/paropkar.bitm/issues/new).

<br>

## Privacy

Paropkar has no ads and no trackers, and never sells or shares student data. Other students can't see your timetable unless you share it with your class, and even then it doesn't show whose it is.

The full list of what is stored is on the site's Privacy page, in [`src/app/privacy/page.tsx`](./src/app/privacy/page.tsx). Update it whenever a feature starts storing something new.

Found a security problem? Please don't post the details in a public issue. Message [@anirxddh](https://github.com/anirxddh) first.

<br>

## License

Paropkar is open source under the [MIT License](./LICENSE). You can use, change and share the code, as long as you keep the licence notice.

The licence covers the code only. Files shared by students, the curriculum books, and the BIT Mesra name and logo belong to their owners.

<br>

<div align="center">
  <p>Started by <a href="https://github.com/anirxddh">Aniruddha Dey</a>, for whoever comes next.</p>
</div>
