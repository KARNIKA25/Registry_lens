# Company search engine with fuzzy matching

**Created:** 12/31/2026 20:56:20  
**Updated:** 12/31/2026 20:59:59  
**Exported:** 12/31/2026 21:31:43  
**Link:** [https://claude.ai/chat/da18c39f-ec00-3ae2-9ed5-3184ba625941](https://claude.ai/chat/da18c39f-ec00-3ae2-9ed5-3184ba625941)  

## User:

> 12/31/2026 20:56:20

> File: companies.csv

So there is this project where i have to build a search engine kinda website. where ..when the user searches for a company ..the search engine automatically gives the result for the search ....also i have a complete dataset of the companies ..and the ps goe like  build a company search
People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

* Find companies by name, old name or company number, even with a spelling mistake
* Show enough to tell two similar companies apart
* Filter by state and status
* Make it clear when nothing matches, and what to try next...so ...you are going to be my project partner and give me some features which can be added..also ive attached the datasat in the chat

## Assistant:

> 12/31/2026 20:56:38

I'll look through your dataset first, so the feature ideas fit what's actually in it.

> Preparing the answer on the company data's state codes.
>
> - Read guidance for inspecting uploads
> - Profile the companies dataset
> - Check duplicates and number format
> - Preparing the answer on the company data's state codes.
> - **Done**

I went through your file: 600 companies, 7 columns, 10 states and 4 statuses. Three things in it should shape the design:

- **Names alone won't identify a company.** 308 of the 600 share their exact name with at least one other, and 57 share both name *and* state.
- **Old names can collide with current ones.** 90 companies have an old name, and in 30 of those cases it matches a company's current name.
- **Company numbers are consistent.** Each one includes a state code and the incorporation year, and all are unique.

**Must-haves (the problem statement)**
1. Search as you type across name, old name and company number.
2. Spelling tolerance, so "Blupeak Infra" still finds "Bluepeak Infra".
3. Result cards showing number, state, incorporation date, status and paid-up capital (in lakh/crore).
4. State and status filters, with a count beside each option.
5. A helpful "no results" screen with close suggestions and a "clear filters" button.

**Features that would make yours stand out**
1. **"Why this matched" label**, such as "Matched old name: Everline Foods Pvt Ltd" or "Close spelling".
2. **Ignore legal endings**, so "Pvt Ltd", "Private Limited" and "(India)" variations don't hide a match.
3. **Same-name warning** ("3 companies have this name"), with the differences highlighted.
4. **Side-by-side comparison** of two or three companies.
5. **Smart filter hints**, like "No match in Kerala, but 2 in Gujarat".
6. **Shareable links** that keep the search and filters in the URL.
7. **Keyboard navigation** with arrow keys and Enter.

For a first version, I'd do the five must-haves plus extras 1, 2, 3 and 5. They directly answer "find the right one anyway", which is what I'd expect judges or reviewers to test.

One important ranking rule: exact company number first, then current name, then old name, then close spellings. Active companies can break ties, but shouldn't be hidden or push a better match down.

Should I build that first version as a working web page with your data in it?

## User:

> 12/31/2026 20:59:39

ok ...now consider all of these advancements and try inculcating the best features out there ..and i'll be using antigravity for building the web..so give me a suitable perfect  prompt to build the project..and also i dont want the ui to be a simple ordinary one...it must rather make the users to be more invloved towards the web

## Assistant:

> 12/31/2026 20:59:59

> Choosing between a file and a Claude Doc for the prompt.
>
> - Choosing between a file and a Claude Doc for the prompt.
> - **Done**

I'll turn this into a single build prompt you can paste into Antigravity, with test searches taken from your data.

> Created file, presented file
>
> - Write the Antigravity build prompt
> - Presenting file(s)...
> - **Done**

Your prompt is ready in `antigravity_prompt.md`. Put `companies.csv` in an empty project folder, open it in Antigravity and paste in the whole prompt.

I gave the site an **investigator's desk** theme, where the user is tracking down the right company. To keep people involved, it has a clickable state map, a compare tray, tricky searches to try and cards that reorder as they type. I left out points and badges, since they'd get in the way of finding a company.

When Antigravity shows its plan, check that it covers the search logic and tests before the visuals. A beautiful page that misses "Blupeak" fails the main task.

For your demo, try this order: a misspelled name, then an old name, then two companies with the same name in the compare tray. If anything looks or behaves wrong after the build, send me a screenshot or the error and we'll fix it.

> File: [/mnt/user-data/outputs/antigravity_prompt.md](https://claude.ai/api/organizations/453a5c34-f0e2-4458-bd11-683920ac9e78/conversations/da18c39f-ec00-3ae2-9ed5-3184ba625941/wiggle/download-file?path=%2Fmnt%2Fuser-data%2Foutputs%2Fantigravity_prompt.md)

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
