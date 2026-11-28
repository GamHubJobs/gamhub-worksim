# GamHub Jobs in WorkSim

GamHub Jobs (from the GamHub Jobs v94 project) runs inside WorkSim as an app on the
work computer, **GamHub Jobs**. It has seven sections:

| Section             | What it does                                                                                                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Job Search**      | Open jobs from GamHub Jobs and from the player's own posts. Filters: country, region/state/city, who may apply from where, international remote, workplace, job type, category, salary currency and minimum, expired jobs. Sorting and pages. |
| **Companies**       | Employers, with their open jobs. Search, industry and country (head office or any other place they work).                                                                                                                                     |
| **Talent Board**    | Published talent profiles. Filters: category, where they live, where they want to work, region or city, remote work, availability, willing to relocate.                                                                                       |
| **Employer Portal** | The player's companies and jobs: register, edit, publish, unpublish and delete; draft jobs; a live preview of the job card.                                                                                                                   |
| **My Profile**      | The player's talent profile: create, edit, preview, publish, unpublish and delete. Contact details are shown only if the player chooses.                                                                                                      |
| **CV Builder**      | As many CV versions as wanted, in v94's six steps (Personal, Skills, Experience, Education, Projects, Contact) plus Layout. Live preview; PDF; printing.                                                                                      |
| **Cover Letter**    | A letter for each job, from a CV and a job on the board, with v94's tones, themes and paragraph writer. Live preview; PDF; printing.                                                                                                          |

Everything is **free**: no plans, prices, credits, limits or "share to unlock".

## Where the data lives

Decided with the owner (28 November 2026): **on this computer**, in WorkSim's own
database (IndexedDB), not on a server.

- Each company, job, talent profile, CV and cover letter is a saved document of
  kind `recruit`. They get what every WorkSim file gets: autosave, backups
  (Storage & backup), exports and safety copies.
- They belong to the player, not to one career save, so every career sees them.
- The boards show the player's **published** records and GamHub Jobs' own
  listings. Drafts never appear on a board.
- There are no accounts and nothing is shared with other people: WorkSim is a
  single-player game. A shared board would need a server and sign-in; see
  "Not done" below.

## GamHub Jobs' own listings

`src/recruit/gamhub/listings.json` holds v94's 20 jobs, its 10 company profiles and
its 6 sample talent profiles, shown read-only and marked "GamHub Jobs listing".

- Talent profiles carry **no contact details, photos or links**.
- No picture is fetched from another website (v94's logos are hosted elsewhere);
  logos show initials instead.
- 17 of v94's jobs name companies that have no profile in its
  `companies-data.js` (v94 shows them with an empty company name). 11 are named
  from their own adverts. v94's "a reputable company" (used for three different
  employers who are not named) stays unnamed.
- Deadlines are real dates, so jobs show "Job Expired" once they pass.

To update them from a newer GamHub Jobs folder:

```
node scripts/convert-gamhub-jobs.cjs "<GamHub Jobs folder>" src/recruit/gamhub/listings.json
```

## International

- **Countries:** every country (ISO 3166-1), with its calling code and the
  currency salaries there are usually paid in (a suggestion only).
- **Places:** country, then the country's own first-level division ("Region" in
  The Gambia, "State" in Nigeria or the US, "Province" in South Africa, "County"
  in Kenya or the UK…), city and address. The Gambia's regions and towns are
  suggested.
- **Salaries:** any ISO 4217 currency; a range, "from", "up to", negotiable or not
  disclosed; per hour, day, week, month or year; plus the employer's own words.
  **Never converted:** a salary in dalasis stays in dalasis, and a minimum-salary
  filter only matches salaries in the same currency and period.
- **Who may apply:** people in the job's country, in chosen countries, or anywhere;
  remote jobs open to several countries count as international remote. Visa
  sponsorship, relocation support, work permits and country-specific requirements.
- **Talent:** where they live, countries and cities they want to work in,
  relocation, remote work, salary expectation in any currency, languages. Work
  eligibility only if the player wants to say it; nationality is never asked for.
- **Documents:** CV headings and letter greetings, subjects and closings in
  English, French, Portuguese, Spanish or German; three date styles; A4 or US
  Letter; phone numbers with the country's calling code; tips for the country
  applied in (photo or not, length, language).

## How it matches v94, and what changed

Kept from v94: the forms and their fields, required fields and minimum lengths
(job description 100 characters, talent summary 80), industries, categories,
experience levels, perks, availability, the CV's sections, wording, order and four
themes (Classic, Minimal, Bold, Elegant), the cover letter's fields, six tones, six
themes and five paragraphs, and the "answer a few questions" helpers for job
descriptions, requirements, company descriptions and talent summaries.

Changed:

- **Saved and managed, not sent to an admin.** v94 sends new listings to an admin
  by WhatsApp or email to be added by hand, and its "update" pages send a request.
  Here the player creates, edits, publishes and deletes their own records.
- **No paywall.** v94's plans (paid job, company and profile listings) and its
  WhatsApp "share 5 times to unlock" gate for profiles and CV/letter downloads are
  not reproduced.
- **The writing helpers are fixed sentences, not an AI model.** v94 calls them "AI
  Write"; here they are "Write for me" and say what they are. The talent summary's
  first sentence is no longer chosen at random.
- **The letter names the company's own country** rather than always "The Gambia".
- **PDFs are made on this computer** with jsPDF (already part of WorkSim), as real
  text. Its standard fonts cover Western European letters; for other alphabets the
  app says so and offers "Print / Save as PDF", which keeps every letter.
- **Pictures** (logos, photos): PNG, JPEG, WebP or GIF up to 5 MB, re-drawn small by
  the game, so nothing else in the file is kept. SVG is refused.

## Not done (and why)

- **A shared board between people, accounts and sign-in.** WorkSim is
  single-player and keeps data on the player's computer; the owner chose that over
  a server. A shared board would need a server (for example GamHub Jobs' own
  Supabase project), sign-in and moderation.
- **v94's other sections** (Career Guide, Interview Prep, Career Hub, Smart Search,
  the guided tour, job documents to download) are outside this work. WorkSim
  already has its own career guidance and interview practice (Real Jobs).
- **Translation of the app's own words.** Documents can be in five languages; the
  app itself is in English.

## Code

```
src/recruit/            records, boards, countries, money, CV, letters, PDF, checks
src/recruit/gamhub/     GamHub Jobs' listings and their loader
src/apps/gamhub/        the app: boards, portals, builders, previews, printing
scripts/convert-gamhub-jobs.cjs
```

Tests: `src/recruit/recruit.test.ts`, `src/recruit/writers.test.ts` (including
the international acceptance checks) and `tests/e2e/gamhub-jobs.spec.ts` (the
whole journey in the browser).
