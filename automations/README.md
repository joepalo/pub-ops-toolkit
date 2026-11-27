# Automations

Workflow automations for pubs, built on personal accounts and made-up data, with nothing connected to any employer's systems.

| Automation | Tool | Status |
| --- | --- | --- |
| [Morning inbox briefing](morning-briefing/) | n8n | Built and tested |
| Booking enquiry to kitchen allergy alert | Make | Next |
| Weekly events and social post drafts | n8n | Planned |
| Guest review themes, weekly | n8n | Planned |
| Morning briefing rebuilt for Outlook | Power Automate | Planned |

## The learning ladder

Each one adds a new skill on top of the last.

1. **Morning inbox briefing (n8n):** schedules, reading email, rules before AI, a fallback when the AI fails, sending email.
2. **Booking enquiry to allergy alert (Make):** a form or email trigger, AI pulling out fields (name, date, covers, allergies), writing a row to Google Sheets, and a branch that alerts the kitchen only when there's an allergy.
3. **Weekly events and social posts (n8n):** reads an events list from a Google Sheet, drafts posts with AI, and emails them for approval. Nothing posts on its own.
4. **Guest review themes (n8n):** reviews collected in a sheet are grouped into themes and actions each week, with the counts checked against the source.
5. **Outlook briefing (Power Automate):** the same morning briefing, rebuilt on Microsoft 365 to learn the tool most job ads ask for.

## Rules every automation here follows

- **A person approves anything that leaves the building.** Automations draft, flag and prepare. They don't accept, cancel, pay or post on their own.
- **Rules before AI** for anything safety-critical, like allergies or legal deadlines.
- **Fail loudly.** If a step fails, the output says so rather than quietly leaving something out.
- **Fictional data in this repo.** Real accounts are connected only by the person running it.
