# MoneyTrack User Guide

MoneyTrack is a personal finance tracker for recording income, expenses and upcoming costs in BDT.

## Sign in and account

Create an account with email and password or use Google sign-in when it is configured. Use the account menu to open this guide, view Developer Information or log out.

## Dashboard

The dashboard shows your available balance, this month’s income, expenses and net result. The available balance is all-time income minus all-time expenses.

## Add income and expenses

Use **Add new** to record a transaction. Choose Income or Expense, enter the amount and category, select the date and payment method, then save. On desktop the Add new action appears in the welcome area and Recent Transactions. On small screens it appears in Recent Transactions only.

## Recent transactions

The list is ordered newest first. If records share the same creation time, a stable record identifier keeps their order consistent. Use **All**, **Income** or **Expense** to filter the list. Six records appear per page; use **Previous** and **Next** when more records are available. After adding a transaction, the list returns to its first page so the newest record is visible. The dashboard requests up to 200 recent records, matching the API validation limit.

## Cost checklist

Enter a title and expected amount in the fixed first row, then save it as a pending checklist item. Saving a pending item does not create an expense. When you pay for it, mark the saved item as complete to create its linked expense. Uncheck it to remove that linked expense and return the item to pending. Editing the item updates its linked expense. Deleting a checklist item keeps any recorded expense in the transaction history.

## Monthly and yearly summaries

Open Financial summaries to review the selected month or year. Monthly summaries include a transaction detail table; yearly summaries show a month-by-month breakdown. Select **Preview** to inspect the A4 report. The report’s PDF and PNG exports use the same report content and layout as the preview. The preview has one vertical scroll area.

## Developer Information

Open Developer Information from the account menu. GitHub, WhatsApp, Discord, LinkedIn and Gmail icons are shown at the bottom of the dialog and open the same destinations as the footer icons. Gmail opens a prefilled compose window; it does not send a message automatically.

## Privacy and data

Financial records are scoped to the signed-in account. Log out when using a shared device. Keep deployment secrets private and use HTTPS in production.


## Authentication and report export (Phase 3.9.6)
- Login and signup now share the MoneyTrack slate visual style.
- Open **Preview** from a monthly or yearly summary to review the complete report. Long monthly tables continue onto additional A4 pages; the final page contains the summation and generated-by footer.
- **Export PDF** prints the same paginated report shown in Preview. **Export image** downloads a PNG for each report page.
- On small screens, use **Add new** in the Recent transactions panel; the welcome-area shortcut is hidden to avoid duplication.


## Phase 3.9.8
- Monthly report image export follows the A4 preview page structure; PDF continues to print the same preview pages.
- Yearly monthly-breakdown table spans the full report content width.
- Developer Information is kept clean without social icons; social links remain in the main footer.
- Auth pages use the MoneyTrack slate palette with a consistent top-left logo position.

### Exporting a report as PDF (Phase 3.9.9)

Use **Preview → Export PDF**. The PDF print view is generated from the same report pages shown in Preview and uses A4 portrait dimensions (210 × 297 mm), with one preview sheet per PDF page. In the browser print dialog, select **A4**, **100%** scale, and turn off browser headers and footers for the closest match to the preview.

### Report export (Phase 3.9.10)
- Monthly reports show up to 30 transaction rows per page; remaining rows continue on the next page.
- Export Image and PDF use the same report-page renderer so their layout stays consistent.
- Choose **Preview PDF** to open the PDF inside a modal, then choose **Download PDF** to save it.
- The three summary figures remain side-by-side on the first page.


### Phase 3.9.12 report and navigation updates
- Exported report images are saved as separate page files (Page-1, Page-2, and so on).
- Report tables show numeric values without repeating the currency prefix in each row.
- The dashboard transaction list displays 15 entries per page with Prev and Next controls.


## Phase 3.9.13

- A4 report pages use a fixed A4 canvas with transaction rows flexibly distributing available vertical space; PDF and image exports retain the same page dimensions.
- Financial summary amounts display two decimal places.
- Recent transactions show 10 entries per page with Prev/Next navigation.
- Authentication Google wrapper border removed; authentication hover and primary actions use the muted light-blue accent `#90D5FF`.

### Phase 3.9.17 — Mobile report preview
The A4 report preview scales to fit mobile and tablet screens without changing the A4-sized PDF and image exports. The report header now includes the MoneyTrack wallet mark in `#90D5FF`.
