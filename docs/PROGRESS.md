# Development Progress

## Phase 1 — Project Initialization

Status: Completed

- Separate GitHub repository configured.
- React TypeScript initialized with Vite.
- React Router and Lucide React installed.
- Project folder structure created.
- Git ignore rules configured.
- AGENTS.md created.

## Phase 2 — Main Application Layout

Status: Completed

- Application title bar.
- Reusable ribbon navigation.
- Four ribbon tabs.
- Main workspace.
- Application status bar.
- HashRouter navigation.
- Lazy-loaded Team and League pages.
- Placeholder pages.
- Global CSS and layout CSS.

## Next Phase

- Reusable data table.
- Search and filter components.
- Pagination.
- Reusable input components.
- Confirmation dialogs.
- Team Management CRUD interface.

## Pending

- Original database schema verification.
- PostgreSQL integration.
- ASP.NET Core backend.
- Authentication and authorization.
- Tauri Windows integration.
- Low-spec hardware performance testing.
## Phase 3 — Shared schedule match views

Status: Completed

- Sale now lists matches for the selected schedule using the existing match service and original team IDs.
- Added compact colored odds/team cells, Over/Under indicators, row selection and pagination (100 matches per page).
- Replaced the goal-results placeholder with a split workspace: match list on the left and an optional results website panel on the right.
- Results include a Burmese/English name toggle, stored End/Close indicators and printing of the displayed page.
- Schedule selection now survives navigation between the ribbon workspace and standalone Sale screen.
- Missing scores and extra values display an em dash. Score entry, result settlement and extra-value calculations remain unimplemented pending business requirements.
- Validation: ESLint and TypeScript/Vite production build passed. Browser visual verification has not been performed.
- External results sites may block iframe embedding; a separate-browser link is provided.

## Sale match table width adjustment

- Replaced fixed pixel column widths with proportional widths and removed the minimum table width so all match columns fit the right panel without horizontal scrolling.
- Long names and headings retain ellipsis and hover titles. Vertical scrolling remains available for longer match lists.

## Commission / Discount dialog

- The ribbon Commission button opens a native modal styled after the supplied Discount reference, preserving the current workspace.
- Save validates and persists the three entered values by account in local storage; Refresh reloads saved values and discards unsaved edits; Close, the title-bar X and Escape dismiss the dialog.
- Only the existing $CASH account is available until customer records are integrated. No screenshot names or default rates are invented. These settings do not yet change sales calculations.
- Validation: lint and production build checked; functional service checks cover persistence and invalid inputs. Browser visual verification remains pending.

## Discount dialog sizing

- Increased dialog width from 350px to 420px and workspace minimum height from 300px to 350px, with wider inputs/buttons and more form padding.
- Retained the viewport width limit for smaller screens.

## Customer Setup dialog

- Clicking ထိုးသားများ opens a lazy-loaded native Customer Setup dialog over the current workspace.
- Fields: အမည်, ဖုန်းနံပါတ် and အမျိုးအစား with ထိုးသား / ဒိုင်, as confirmed by the user.
- Save validates the name/type, prevents duplicate names, persists the customer locally with a generated stable ID and clears the text fields for the next entry. Phone numbers remain strings and are optional.
- Close, title-bar X and Escape dismiss the dialog. Saved customers appear alongside $CASH when Discount is next opened, and their settings use customer IDs.
- Checks passed: ESLint, production build and functional service checks for customer/dealer persistence, validation, unique IDs, phone preservation, discount integration and corrupt storage protection.
- Browser visual verification remains pending. Customer edit/delete and sales customer selection remain outside this change.

## Customer Setup appearance refinement

- Reworked the dialog with a restrained blue header, stacked labels, larger inputs, selectable account-type cards and a separated footer with primary Save and secondary Close buttons.
- Added consistent spacing, Burmese-friendly line height, hover/focus states and viewport height limits. No animations or dependencies added.
- Validation: lint and production build; browser visual review remains pending.

## Editable goal results and wider match list

- Changed goal-results desktop split to 68% match list / 32% browser panel, preserving the reference column order and compact table styling.
- Home/Away goal cells now support direct numeric entry. Enter or leaving the cell saves, Escape restores the previous value, and invalid input restores the previous value with an error message.
- Added optional homeGoals/awayGoals to existing match records. Older records display zero for entry without changing stored records merely by viewing them. Score writes preserve IDs, odds, schedule and flags.
- Sale's G column shows recorded scores when the screen is opened again. No settlement or End/Close automation is introduced.
- Checks passed: lint, TypeScript/Vite build and service checks for persistence, zero goals, legacy records, preservation of other fields, schedule isolation and invalid score rejection. Browser visual verification remains pending.

## Goal entry keyboard navigation

- Enter saves the current Home or Away goal and focuses/selects the next match's Home goal, including across pagination boundaries. The focused match is highlighted.
- Tab retains normal field navigation. Invalid inputs or failed saves do not advance. At the final match Enter saves and keeps focus in place.
- Avoid duplicate saves on the blur following Enter and ignore Enter during IME composition.
- Lint and production build passed. Browser keyboard verification remains pending.

## Corrected Home/Away keyboard flow

- Enter now saves Home and focuses Away in the same row; Enter from Away saves and focuses the next row's Home (including the next page).
- Clicking any goal explicitly selects that value for replacement and highlights its row, allowing corrections after previous saves. No input is disabled or made read-only after saving.
- Held Enter does not repeatedly advance through cells. Tab/Shift+Tab remain native browser navigation.
- Checks passed: lint, production build and component-handler checks for Home/Away advancement, duplicate blur prevention, click reselection and correction, invalid values and held-Enter behavior. Full browser keyboard verification remains pending.

## Sale team selection and temporary entries

- Home/Away team clicks now select the match and team in the Sale form and focus/select ပေးငွေ (Payment), following the user's corrected workflow.
- Enter in Payment appends a temporary Body entry on the left. Entries snapshot match/team IDs, names, entered units/payment and HDP; subsequent selections do not alter existing rows.
- Payment resets after adding an entry. Invalid/zero payments are rejected, held Enter is ignored and users can remove temporary rows with the row's remove button.
- Added draft payment total, entered-unit total, team count, selection and pagination for more than 100 draft rows.
- Rows live only in the mounted Sale session; permanent Save/slip printing and odds/discount/commission calculations remain pending. No payment-to-unit conversion rule has been assumed.
- Checks passed: lint, production build, draft validation and component-handler checks for every home/away selection, Payment focus, record snapshots, payment reset, duplicate-zero prevention and removal. Browser interaction verification remains pending.

## Over / Under temporary entries

- Up and down arrows are now keyboard-accessible buttons selecting Over and Under respectively, with the same Payment focus and Enter-to-add workflow as team entries.
- The form shows the selected direction in Type and Team. Temporary rows display the direction and snapshot O/U instead of HDP for these selections.
- Selection types distinguish Body team entries from match-level Over/Under entries; goal entries do not count as extra selected teams.
- Lint, production build and handler/model checks passed for arrow selection, direction labels, O/U snapshots and existing Body entries. Browser interaction verification remains pending.

## Editable Sale HDP and O/U

- HDP and O/U cells in the Sale match table are directly editable and select their text on focus. Enter or blur/Tab saves; Escape cancels; invalid values restore the previous odds with an error message.
- Added shared formatMatchOdds validation/normalization used by Match Management and the match service. Supports existing forms such as 1(20), 1+20 and 2-50.
- Saved odds update the underlying match and both Sale views. Selecting a team or adding a draft reads current persisted match data, so an earlier selection cannot cause a new entry to use stale odds.
- Temporary Body entries use the saved HDP; Over/Under entries use the saved O/U. Previously entered temporary rows retain their original odds snapshots.
- Checks passed: lint, production build and service/handler checks for persistence, normalization, field preservation, new entry odds, prior snapshot preservation, text selection, Enter/blur saves, Escape cancellation and invalid input recovery. Browser interaction verification remains pending.

## Sale odds-first entry workflow and commission calculation

- Selection now fills the top odds fields and selects the middle odds adjustment, matching the highlighted field in the supplied reference.
- Enter sequence: edited odds -> Unit -> calculated Payment -> temporary transaction. Successful entry returns to the odds adjustment for repeated entry. All three odds fields support Enter, and held Enter/IME composition do not advance unintentionally.
- Per-entry odds overrides and the Odd multiplier are snapshotted on the transaction without modifying shared match odds. The existing right-table edits remain shared match edits.
- Transactions now show Type, Match, Team, direction arrow, Unit, Odd, HDP/O/U, current score, commission and payment, with local removal/pagination retained.
- User-confirmed direction: Body favorite/red = up; Body other/blue = down; Over = up; Under = down.
- Connected saved customers and their Body/Goal commission rates. User-confirmed formula: Payment = Units × ribbon unit price × (1 − applicable commission / 100), rounded to two decimal places. Do not deduct the separate Discount value. Payment remains editable before entry.
- Shared ribbon unit price with Sale using the existing context. Missing configured rates display zero; unreadable settings block calculation instead of silently ignoring errors.
- Lint and production build passed before the user instructed us to stop testing. Browser testing was stopped at the user's request; no browser interaction success is claimed. User will test the final workflow.

## Corrected Unit entry box

- The first/circled Unit box is read-only. The second Unit box now owns the entered units, focus target and Enter-to-Payment handler.
- Enter sequence is now odds -> second Unit box -> Payment -> temporary transaction. Read-only numeric fields are skipped during Tab navigation.
- No tests or checks run, as requested by the user.

## Read-only Unit appearance

- Styled the first Unit box with a gray background, muted border and readable text so it is visibly distinct from the white editable Unit box.
- Kept its appearance consistent when clicked; no tests or checks run per the user's instruction.

## Match odds select-on-entry

- All four Myanmar Odd Details numeric fields select their full existing value on focus or click, so typing replaces zero or a prior value immediately. Applies to new and edit match dialogs and keyboard Tab focus.
- No tests or checks run, following the user's instruction.

## Match odds spinner controls

- Removed browser up/down spinner controls from the four numeric Myanmar Odd Details fields while keeping numeric entry and automatic text selection.
- No tests or checks run, as requested.

## Sale workspace text cleanup

- Removed the Temporary record-count strip above the left table and the permanent HDP/O/U keyboard hint above right-table pagination.
- Kept visible errors and an assistive-technology announcement for saved odds without reserving workspace space for it.
- No tests or checks run, as requested.

## Saved sales and net Unit balances

- Enabled Sale Save for nonempty temporary transactions. One local-storage write commits the current batch with schedule, timestamp, account IDs and immutable transaction snapshots. Drafts clear only after successful persistence; failed writes keep them available.
- Body Extra now shows saved upper Units minus saved lower Units per match. Total Goal Extra shows saved Over Units minus saved Under Units. Amounts aggregate across customers within the same schedule.
- Unsaved additions/removals do not affect the right-hand balances. Successful Save refreshes them; reopening Sale restores balances from persisted batches. Equal opposing entries display zero; nonzero values show their remaining up/down side.
- Repeated saving of an already stored transaction ID is idempotent. Invalid saved data blocks overwrite, and a storage/read error displays unavailable balances rather than misleading zero values.
- Commission and Discount now refer to the same Body/Goal rate. The transaction Discount column displays that saved commission percentage. Removed the redundant separate Discount input while preserving its legacy stored field without applying a second deduction.
- User confirmed balances use Units, not Payment, and Goal uses Over minus Under. No tests, lint or build checks run, as requested by the user.

## Saved balance formatting and colors

- Body Extra always uses the amount(H) format; Total Goal Extra always uses amount(O), including blue/lower balances as confirmed by the user.
- Upper/Over net balances are red, lower/Under balances are blue, and balanced values are black 0(H) / 0(O). Amounts show absolute magnitude without signs, arrows or thousands separators.
- No tests or checks run, as requested.

## Balance status correction

- Per the user's correction, the status letter now changes with direction: red upper/Over uses (H)/(O), blue lower/Under uses (L)/(U), and black zero remains 0(H)/0(O).
- Supersedes the preceding fixed-suffix display convention. No tests or checks run, as requested.

## Saved balance readability

- Increased Body Extra and Total Goal Extra values to 14px bold for all statuses, retaining red/blue/black direction colors.
- No tests or checks run, as requested.

## Compact bold time and odds columns

- Applied 14px bold text to Sale match Time, HDP and O/U, matching the saved balance values.
- Reduced time/odds and arrow column widths and horizontal padding; allocated more width to team names and equal-width Body/Goal Extra columns.
- No tests or checks run, as requested.

## Compact match columns without clipped text

- Replaced overly narrow percentage widths with explicit compact Time/odds/arrow widths, leaving flexible widths for team names and proportional space for saved balances.
- Removed ellipsis from Sale match headings, cells and team buttons. Longer text wraps and row heights grow as needed; Time keeps its full AM/PM value on one line.
- No tests or checks run, as requested.

## Zero Unit and Payment entries

- User confirmed Units can be zero for customers whose calculation/payment happens later. Zero is now accepted for both Units and Payment through entry, payment calculation, temporary rows and persisted-sale validation.
- Blank, negative, nonnumeric and non-finite values remain invalid. Odd multiplier must still be positive.
- A saved zero-Unit entry contributes zero to Body/Goal Unit balances; no next-day settlement workflow is invented.
- No tests or checks run, as requested.

## Stop Enter after temporary entry

- After adding a temporary transaction, clear the focus request and blur Payment instead of automatically focusing the odds input.
- Another Enter does not advance into a new entry. Selecting a team/arrow still starts the normal odds -> Unit -> Payment flow.
- No tests or checks run, as requested.

## Match time font weight

- Changed Sale match Time values to regular weight; odds and saved balances remain bold.
- No tests or checks run, as requested.

## Sale split and reference transaction columns

- Changed the workspace split to 44% temporary transactions / 56% matches, giving the right table more room.
- Matched transaction column order/text to the reference: Type, Match, Team, direction, Unit, Odd, HDP, Curr... and Dis.... Removed the extra Payment and separate remove columns; payment remains stored and available in the row hover title.
- Kept removal available in the leading row cell on hover or keyboard focus. The Unit total now sits directly below the Unit column.
- No tests or checks run, as requested.

## Default goal display in Sale

- The right-side G column displays 0-0 when no result is recorded, while retaining entered scores. This is a display fallback and does not save a result automatically.
- No tests or checks run, as requested.

## Adjustable tables, team readability and upper-team switching

- Removed horizontal Time padding and reduced its default column from 80px to 66px. Sale match team names use 13px text, wrap in full, and rows are at least 38px high.
- Kept temporary-list Match text shortened with ellipsis and its full name available on hover; adjusted its default column proportions to match the compact reference.
- Added reusable column-border resizing to both Sale tables and the goal-results table. Drag a header border or use its Left/Right keys to resize. Adjacent columns share space so the table continues to fit the panel; widths are remembered separately for each table. Draft totals follow the resized Unit column.
- Right-clicking either Sale match team now makes that team upper/favorite (red) and the other team blue, as confirmed by the user. Only the homeFavorite flag is updated; team IDs and other match data are preserved. Existing entry odds and transaction snapshots are retained.
- Increased goal-results team names to 13px with wrapping and 30px rows.
- Changed lower Body status from (L) to (A); positive/zero Body values use (H), and Goal retains (O)/(U).
- No tests, lint or build checks run, following the user's instruction.

## Match odds entry

- One click selects the full HDP or O/U value. Enter saves and selects O/U, then the next row's HDP. The final O/U ends editing.
- Production build passed. Project lint reported 12 errors.

## Sale unit entry

- Enter in Unit calculates payment and adds the temporary transaction immediately. Manual payment entry remains available. Save still commits the list.
- Build passed. Project lint still reports 12 existing errors in other files.

## Sale totals and payment display

- Styled read-only unit and amount totals like the locked Unit field. Payment defaults to the draft total and remains editable. Amount and automatic Payment display whole numbers while transaction values retain their precision.
- Build passed. Lint still reports 12 existing errors.

## Sale amount precision

- Restored two decimal places for read-only Amount. Automatic Payment still rounds to a whole number. Build passed. Lint reports the same 12 existing errors.

## Delete temporary Sale rows

- Selecting or adding a temporary row focuses it. Delete removes the focused selection through the existing remove action. Form inputs keep normal keyboard editing.
- Build passed. Lint reported the same 12 existing errors.

## Live Sale balance

- The read-only balance displays Amount minus Payment to two decimal places as the user types. Empty payment counts as zero and overpayment produces a negative balance.
- Build and seven calculation checks passed. Lint still reports 12 existing errors.

## Sale odds keyboard navigation

- Enter saves and selects O/U after HDP, then HDP on the following row across pages. The final O/U ends editing. Invalid odds and Escape do not advance.
- Six handler checks passed. Build passed. Project lint reported 12 existing errors.

## Confirm favorite team changes

- Right-clicking either Sale team opens a Burmese confirmation beside the pointer. OK applies the favorite change. Close or Escape cancels.
- Production build passed. Lint still reports 12 existing errors.

## Sale Unit total border

- Added a blue border and light background to the centered Unit total beneath the temporary rows. Build passed. Lint still reports 12 existing errors.

## Stable Sale entry layout

- Entry warnings and save confirmations share the fixed-height title bar. Warnings take priority and expose the full text on hover. Neither message adds a row above the transaction tables.
- Production build passed. Lint still reports 12 existing errors.

## Full-page slips and positive Sale units

- Both entry paths reject zero units with a Burmese warning. Saving also checks each row. Saving opens the newest slip in the full-page Slips route.
- Added schedule and account filters, totals, selection and paginated details. Print and messaging are disabled. Machine and operator data are unavailable.
- At startup the app removes pre-slip sales across schedules once per browser storage origin, as requested. New slips retain their received payment.
- Production build and isolated service checks passed. Headless Edge verified zero rejection, saving and opening a 500-unit slip with 50,000.00 amount, 40,000.00 paid and 10,000.00 balance. Lint still reports 12 existing errors.

## Saved slip editing and removal

- Added inline units, goal line, signed adjustment and commission editing. Enter or blur saves and Escape cancels. Delete or the row remove button deletes a single detail or a whole slip. Removing the final detail removes its slip.
- Recalculate amounts, rounded received payments, balances, counts and totals. Preserve unrelated slips, match settings and customer rates.
- Service checks with in-memory storage and an isolated Edge session covered editing, validation, cancellation and both Delete shortcuts.

## Slips row controls

- Removed per-row delete icons from both Slips tables. The Delete key still removes the focused slip or detail row.

## Continue Sale after saving

- Successful saves keep Sale open, refresh balances, clear the draft and select the odds field. Saved slips remain available through the ribbon.

## Column resizing lint fixes

- Separated the table ref from header controls and render values in both Sale tables and Results. All 12 React ref errors are fixed. Project lint and production build passed. Headless Edge verified keyboard resizing and saved widths in all three tables.

## Reset Sale odds after entry

- Successful add and save reset the price fields to 0, 0, 1. Validation failures retain entered values. Lint, production build and isolated Edge checks passed, including preservation of the saved odds.

## Clear Sale selection on save

- Successful saves clear focus, match and team selection, type and row highlights. Selecting a new team still focuses odds. Lint, build and isolated Edge checks passed.

## Clear match and team after adding a draft

- Adding a temporary transaction clears match, team, type and match highlight while retaining the new draft selection. Lint, build and isolated Edge checks for reset and Delete passed.

## Preserve deleted slip numbers

- New slips no longer reuse deleted numbers. Tests covered deleting 4 and creating 5, removing the last detail, emptying a schedule and separate schedules. Lint and build passed.

## Three commission settings fields

- Replaced the inline successful-save message with a compact modal and focused OK button. OK, Enter on OK or Escape dismisses the confirmation while keeping commission settings open; only successful saves show it.

- Enlarged the commission dialog to 560px wide with a 460px workspace, constrained to the viewport. Expanded fields to 120px by 32px, increased text size and spacing, and kept the account list independently scrollable.

- Renamed the third commission field from အလျော့ to အကောက်, including its accessible label. Storage and calculation behavior remain unchanged.

- Removed the English “Saved.” suffix from the commission save confirmation; retain သိမ်းဆည်းပြီးပါပြီ။

- Enter in a commission input advances to the next input and selects its value, wrapping from Discount to Body commission. It no longer submits the form; the Save button still saves. Ignore composition Enter and repeated key presses.

- Made all three fields plain decimal-entry text boxes with no spinner arrows. Focus or a single click selects the entire value for replacement. Existing service percentage validation remains in place.

- Restored the third Discount (အလျော့) input alongside Body and Goal commission to match the user's reference. Save all three per account, validate discount percentages and format saved discounts to two decimal places. Existing blank discounts remain compatible; Sale calculations retain their existing rules.
- Project lint and production build passed.

## Reports layout references

- Renamed the third report's ပေးငွေ column to ရပေး, including its preview heading.

- Matched the third report's control panel to the latest reference: schedule range, customer selector and Preview/Print/Exit only; hide slip filters, သုညမပါ and Dot Print.

- Corrected the report checkbox label from စုစုပေါင်း to သုညမပါ as requested; this is a label change for the empty report UI.

- Fixed the Print scope box height and option spacing so All and Choice fit within its border at the larger font size.

- Restored the All/Choice print scope box only for the second report, လက်ငင်းအလျှော်စာရင်း. Choice remains disabled while record selection is unavailable.

- Replaced the report date pickers with existing-schedule dropdowns sourced from scheduleService. Display dates as day/month/year, default to the active existing schedule (or latest) and disable selection when no schedules exist.

- Clarified control visibility: remove slip filters and the totals checkbox only from အလျှော်စာရင်း. Restored them for the other three reports.

- Removed both slip range filters and the စုစုပေါင်း checkbox as requested.

- Enlarged report text to 14px and workspace table text to 13px with taller controls and a wider report selector. Increased shared ribbon labels to 16px and tabs/schedule fields to 15px, including Home. Print table sizing remains suited to A4.

- Increased report page and preview text to medium weight, with semibold filter labels and column headers for readability.

- Removed the All/Choice print scope control at the user's request. Print and Dot Print buttons remain.

- Added pointer and keyboard column resizing to all four report tables using the existing reusable controls. Each layout saves widths separately and its print preview uses those saved proportions. Switching layouts reloads the appropriate preferences.

- Widened the detail report's ပွဲစဉ် column to 22% in the workspace and preview to allow space for both team names.

- Keep report column headers visible while scrolling the table. Renamed ဖော်ရန် to ပရင့် and connected it to the printable preview.

- Updated the date filter labels to the user's wording: အပါတ်စဉ်မှ and အပါတ်စဉ်အထိ.

- Corrected the first three report names to the user's exact Burmese labels: အ‌လျှော် စာရင်း, လက်ငင်းအလျှော်စာရင်း and ငွေစာရင်းရှင်းတမ်း. The fourth label stays unchanged.

- Follow-up: keep both slip filters, totals checkbox and All/Choice print scope visible for every report type, including empty tables. Prevent filter panel shrinking.

- Replaced the Reports → စာရင်းများ placeholder with a lazy-loaded desktop report workspace: report selector, date range, account and slip filter shells, blue table headers, totals strip and empty-record status.
- Added detail, slip, customer summary and daily layouts with no sample records or financial calculations. Preview opens an A4 sheet with alternating blue/peach rows, report heading, footer, zoom controls and browser printing. Escape or Close returns to the workspace.
- Lint and production build passed. Visual fidelity and printer output have not been verified in a browser.
## Finish final goal result entry

- Corrected the footer label to ဂိုးရလဒ်ပေါင်း and made all four footer button labels bold (700).

- Renamed the disabled Lock footer button to the user's label: ၈ိုးရလဒ်ပေါင်း.

- Corrected scrolling per the user's clarification: table fits its panel with no horizontal scrollbar and scrolls vertically for additional matches. Restored standard 100-row pagination for large schedules. Added the reference's four footer buttons: Print, Lock, Calculate and Exit; Lock and Calculate are disabled pending confirmed labels/actions.

- Removed the visible keyboard hint and save-status strip, retaining accessible save announcements. Results now scroll horizontally for wide columns without a vertical table scrollbar. A ResizeObserver sets page capacity from available height; Previous/Next appear only when matches need multiple pages. Enter navigation uses that capacity across pages. Team names stay on one line with full names in tooltips.
- Lint and production build passed; browser layout has not been visually verified.

- After a valid Enter on the final match's Away score, clear input focus, pending navigation and row selection. Earlier rows continue to the next match's Home score, including across pages. Invalid entries retain the existing error behavior.

## Confirm Sale saves with existing goal results

- Before saving, check current match records for draft match IDs. If either goal field exists (including an explicitly entered zero), show a Burmese modal listing affected matches and warning about previous transactions. Cancel or Escape preserves the draft; only explicit confirmation continues saving. Matches without stored goal fields save normally.
## Slips totals at the panel bottom

- Added the missing machine and operator dropdowns, matching the reference order: schedule, machines, operators, customer/dealer. Machine/operator selectors contain All only until those records and slip metadata are implemented; no fake M1 or operator IDs are introduced.

- Matched the top toolbar to the four reference buttons: Print, Send SMS, Send Phone and Exit. Removed the extra Sale button and added consistent icon tiles, colored icons and clearer spacing. Printing/messaging retain their existing disabled state.

- Added a draggable horizontal divider between summary and detail panels. Up/Down adjusts the split; Home or double-click resets it. Save the split independently as a layout preference, with limits preserving both panels.

- Styled summary totals as a distinct blue strip with a raised top divider, stronger bottom border, extra spacing and bold values, keeping amounts aligned under their columns.

- Renamed summary headings to ကျသင့်‌ငွေ and စလစ်ထုတ်အရေအတွက်. Money User now displays an automatically checked, disabled checkbox on every slip as a presentation placeholder, without changing saved records or business logic.

- Added missing စက်ကိုင်, စက် and Money User summary columns with unavailable values shown as em dashes. Improved the detail commission column's input typography; continue displaying each slip's saved commission to two decimal places, as confirmed by the user. One additional reference header awaits legible wording. Lint and build passed.

- Keep the slip summary totals at the bottom of the upper panel, including when only a few slips exist. A flexible empty table row fills unused space; the existing sticky footer keeps totals visible when rows scroll vertically. Constrain panel and scroll area heights so long lists scroll inside the panel. Totals still cover all filtered slips, across pages.
## Public CSV demo preparation

- Prepared a standard Ubuntu GitHub Actions build/deploy workflow for free GitHub Pages hosting, with relative Vite asset paths. Publishing remains blocked until a GitHub account with write access to austinakkh/Euro is connected; the current AungKoKoHein identity received a 403 on push.

- User confirmed all three team/league CSVs are public and approved publishing them for a live demo. Added narrow Git ignore exceptions for those files and automatic JSON generation before development/build. Kept other exports and generated JSON ignored; documented the static build and per-browser demo storage in docs/DEMO.md.
## Live commission amounts and winning fee rules

- Changed searchable dropdown empty text to ရှာမတွေ့ပါ။ and constrained the portal dropdown to the field width. Removed the inherited viewport-sized minimum width causing the oversized message.

- Replaced the Sale customer/dealer native select with the existing searchable combobox. It is focused on opening, supports Burmese/English typed filtering, arrow navigation and Enter selection, and commits only existing accounts. Its dropdown renders in a portal so the compact form's scroll container cannot clip the options.

- Latest entry behavior: focus ထိုးသား/ဒိုင် automatically when Sale opens for keyboard account selection. Typing Units no longer updates Amount or Payment or clears a manually entered payment. Enter validates and adds the row through the existing handler, then refreshes totals with commission deducted and the default payment rounded to an integer.

- Made Sale ပေးငွေ accept non-negative whole numbers only and rounded its default to the nearest whole amount. Calculated Amount retains cents; saved received payment uses the displayed whole-number value.

- Confirmed Body/Goal commission as an immediate entry percentage reduction: 1,000 units × 100 at 2% displays 98,000 in Amount and default Payment. Live fields follow the selected market and account, and selected draft rows retain their saved commission display. Draft totals return after entry. Saving existing drafts excludes a pending unsaved entry's preview amount.
- Capture the account's အကောက် rate on each new line as winningFeePercent without reducing entry payment. Saved rates survive later account changes; old slips without the snapshot remain readable and are not assigned a historical rate.
- Added a separately tested payout calculation for an explicitly supplied result and profit: fee applies to winning profit only; ties return the supplied stake and losses return zero. The confirmed 20% and 100% wins at 5% fee yield 19% and 95% net profit. Automatic score/odds settlement is not connected: negative-line adjustments and Goal outcome examples remain unconfirmed.
- Isolated settings, entry deduction, persistence, fee, tie/loss and legacy compatibility checks passed via node scripts/check-commissions.mjs. Lint and production build passed.
## Slip Delete focus handling

- Replaced the strict event-target-equals-row guard so Delete also works when a child button has keyboard focus. Clicking non-editable detail content, including direction icons, focuses its row. Inputs, selects and contenteditable regions retain text deletion; repeated, composing and modified shortcuts are ignored. The remote user's exact local browser/version remains unknown.
- Keyboard eligibility checks and existing commission/storage checks passed. Lint and production build passed; the other PC has not yet been verified.
## Matching Sale current-score displays

- Draft Current score now displays the matching current schedule score with the same 0-0 defaults as the match table's G column. Look up by match ID so rows for different matches keep their own scores. Retain recorded entry snapshots and the explicit-goal save warning semantics.
## Sale general options and PDF receipts

- Option persistence, kickoff boundaries, invalid dates, midnight and rendered receipt contents passed isolated checks. Existing commission/storage and Delete shortcut checks passed. Lint and production build passed. Physical printer setup and browser PDF destination selection remain manual.

- Renamed စာရွက် to အထွေထွ and added the four requested checkbox options in a compact, dismissible popup. Persist Print and Hide by Time preferences separately. ပွဲပြီးဖျောက် and ဖုန်းဖြင့်ပို့ရန် remain disabled without business actions.
- With Print enabled, a successful save opens the browser print dialog for Save as PDF, using the saved slip number, account, schedule date, save time, market-marked teams, recorded odds, Units and Total Units. Receipt uses the reference's narrow layout, Copy[1], Thank You and Host[—] because machine metadata is unavailable. A print cancellation does not undo the sale.
- Hide by Time filters matches whose scheduled local match date/time has passed, before pagination and in the entry selector. Invalid times remain visible; turning the option off restores the list. Schedule one timer for the next kickoff and refresh after window focus/visibility changes; no timer runs with the option off. Existing drafts/slips are retained.

- Customer Setup now shows the shared save confirmation with an OK button. Validation errors remain inline.

- Discount / Commission initially displays 5 for accounts with a blank winning fee. Saved rates and sales calculations are unchanged.
- Allow saving a manual winning fee, including zero, while leaving both commission fields blank.
- Sales plays a short tone for successful selections and a rising two-note chime when adding a temporary transaction.

## Sale Log

- Reports > Sale Log records new slip edits, row deletions and whole-slip deletions. Filter by schedule or account and compare original and revised rows in paginated panels. Machine and operator metadata remain unavailable.
- Verified chained revisions, failed and unchanged edits, deletion and later sales with node scripts/check-commissions.mjs. Lint and build passed.
- Sale Log loads history only on View. Changing filters clears the list and comparison panels.

## Slip editing dialogs

- Slips summary ကျသင့်ငွေ, ပေးငွေ and ကျန်ငွေ now display whole numbers with comma separators, including their totals. Underlying cent values and calculations are unchanged.

- Double-click a summary row to reassign the whole slip or a detail row to edit the selection and rates. Single click selects. Enter does not open either editor. Reset Goal is disabled pending its definition.
- The existing Sale Log displays customer and detail change descriptions and supports both original and new account filters. Service tests, lint and build passed.
- Restored Burmese Unicode reasons for saved Sale Log changes and arranged Edit Slip Detail in two columns of five fields.
- Both slip editors and the row Delete shortcut ask for confirmation in Burmese. No is focused by default. Removing the final detail warns that the whole slip will be deleted.
- Successful slip and detail deletions now show the shared OK dialog after Yes.

## Report PDF preview

- Recalculate now captures each used account's currently configured winning fee and all three results reports consume that calculation snapshot. This fixes recalculation continuing to show -202,000 from an older 2% fee when the account is now configured for 5% with saved 3% commission: the result becomes -196,000. Original slips/history and their saved per-bet commission remain intact. Legacy calculation snapshots stay readable; unconfigured fees fall back to the slip's captured fee.

- Confirmed the 2,000-unit × 100 example: 100% gambler win, 5% winning fee and 3% commission produces house result -196,000 across all three result reports. Added a regression distinguishing the -202,000 result produced by a saved 2% winning fee. Existing slips retain their captured fee; correcting one uses Edit Slip Detail's fee field.

- Corrected အလျှော် စာရင်း's amount column to show signed house win/loss instead of the gambler's returned payout. A 50,000 bet fully lost by the gambler now shows 100% and 50,000 house winnings, rather than zero. Detail, slip and customer reports share per-line house settlement, including captured winning fees and commission, and their totals agree. This supersedes the earlier detail-report payout display.

- Removed the positive plus sign from အလျှော် စာရင်း percentages: 100% and 20% display directly; negative percentages retain their minus sign in inline and printed reports.

- Implemented ငွေစာရင်းရှင်းတမ်း grouped by customer over the selected schedules/slips. နိုင် sums positive individual house results; ရှုံး sums negative house results, including each saved line's commission under the confirmed rules. ရပေး sums original received slip payments. နိုင်/ရှုံး ပမာဏ = နိုင် + ရှုံး − ရပေး. Opposing wins/losses remain separate before netting.
- Matched the customer statement print/PDF to the reference with six proportioned columns, pale purple headers/footer, neutral rows, original-payment and final-balance totals plus Report Footer on the final page. All statement amounts display whole numbers while calculations retain cents. Mixed-account payments and incomplete historical results remain unavailable rather than duplicated or inferred.
- Verified separate wins/losses, cross-schedule grouping, commissions, cash allocation, filters and footer totals in service tests. Checked a synthetic 21-customer preview in headless Edge; lint and build passed.

- နိုင်/ရှုံး ပမာဏ and ရ/ပေး now display rounded whole numbers with comma separators across inline reports, preview, PDF/print and their footer totals. Underlying cents, calculations and total aggregation retain their precision; other columns keep their existing formats. Unavailable values remain a dash and rounded zero has no minus sign.

- Fixed Calculate enabling reports while untouched goal inputs still had undefined stored scores: confirming now persists the displayed zero goals for that schedule before recording readiness. Existing entered goals and other schedules remain intact. Also fixed Edit Slip Detail failing to save an explicitly confirmed zero winning fee on a legacy line.

- Implemented the confirmed လက်ငင်းအလျှော်စာရင်း amounts: house win/loss after winning-fee and per-line commission, with ရ/ပေး equal to that amount minus the slip's actual received payment. A 100,000 full win at 5% winning fee shows -95,000 without commission; at 2% commission it shows -97,000. Received payments of 0 / 30,000 give balances -97,000 / -127,000. Totals consume these calculated rows.
- Commission applies to each line on win, loss or tie using its saved rate and original gross stake. Received payment does not change the settlement stake. Mixed-account filtered slips retain an unavailable received-payment allocation. Missing scores or legacy fee/stake data retain unavailable results.
- Confirmed full/partial/zero payments, commission on wins/losses/ties, mixed Body/Goal rates, account filtering and footer totals in isolated service tests. Existing commission tests, lint and build passed.

- Renamed the second report's visible title to လက်ငင်းအလျှော်စာရင်း, removing the English prefix. Its print/PDF footer now follows the reference: a blue-gray totals row aligned beneath the three amount columns, then a centered Report Footer band on the final page. Totals sum existing filtered row amounts; unavailable values remain unavailable.

- All four Reports now share an A4 paginated preview with wrapping side-by-side pages at reduced zoom (25–150%). Measure actual row heights after fonts load, repeat column headers and show the title on the first page. Totals/footer appear only on the last page. Each sheet displays its page number and the status displays total pages.
- Print / Save PDF uses the same page ranges at full A4 size, independently of preview zoom. Daily Sales View now uses this common preview instead of the embedded PDF viewer; first-three-report View remains inline. The measurement copy is removed once pagination completes.
- Verified 110-row detail and Daily Sales previews in headless Edge at 50% zoom: three sheets appear side by side. Detail with wrapped names uses four pages; Daily Sales uses three. The generated Daily Sales PDF has three A4 pages. Pagination tests, lint and build passed.

- Revised zero-line odds display per the latest request: -70 remains accepted in inline entry, but canonical storage/display is 0(-70). Compact parenthesized input remains readable for compatibility.

- Match inline odds now accept -70 and (-70), normalized to (-70) rather than 0(-70). Existing zero-line odds display compactly in Matches; New/Edit Match saves the compact form. Shared parsing supports both old and compact representations in sale entry and settlement, preserving the zero goal line.

- New and Edit Match now reject a team already used by another fixture in the same schedule, regardless of Home/Away position, opponent, kickoff time or match date. Rejections preserve existing records and IDs. Different schedules can reuse teams; existing duplicate records are retained for manual correction.

- Updated New Match entry per the revised request: initial focus is now the native time input's hour segment, with seconds retained through step=1. Enter on a valid time advances to Home Team, followed by Away Team and the existing four odds fields. Input Enter never saves.

- New Match opens with Home Team focused for immediate keyboard entry instead of League.
- Corrected initial focus timing: explicitly focus and select Home Team after showModal(), since React autofocus runs while the dialog is still closed.
- Match odds Enter navigation follows Body line → Body adjustment → Goal line → Goal adjustment, selecting each next value. Enter in inputs never implicitly saves; Enter on the final odds field stays there. Explicit Save button activation remains available.
- Extended the Match entry sequence: Enter confirms a highlighted Home Team and advances to Away Team, then confirms Away Team and advances to Body handicap. Already-selected teams advance on Enter too; empty/unmatched searches stay in place. Mouse selection keeps focus until Enter is pressed.

- Matched the first report's print layout to the supplied reference: fixed eleven-column proportions, cyan/tan alternating rows, blue-gray headers, amount total and Report Footer. Print copies format unit/amount separators and two-decimal multipliers without changing saved or on-screen values. Incomplete amounts produce an unavailable total. Repeated print headers and unsplit rows support multiple pages.

- Implemented confirmed Body and Goal Over/Under settlement in the first detail report. House percentages invert gambler results; the amount is the customer's returned stake plus/minus the result, with the saved winning fee deducted only from winning profit. At 1+20 and 1–0, a 10,000 upper bet shows -20% and 11,900 after a 5% fee; lower shows +20% and 8,000. At 0–0 lower shows -100%; at 2–0 upper shows -100%. At 1(0), 2–1 returns the original payment to either side.
- Negative adjustments reverse the exact-line result and Goal uses total goals under the same confirmed rules. The အဆ column does not affect this calculation. Existing per-entry commission deductions remain applied once. Missing goals or a missing captured fee on a winning legacy entry leave unavailable amounts as a dash. Other report settlement summary columns remain unavailable.
- Verified settlement cases, report integration/filtering, existing commission tests, lint and production build.

- Refreshed application modal surfaces with consistent spacing, borders, shadows and focus states. Shared messages use icons and Burmese headings: blue confirmation, amber warning, red destructive actions and green success. Slip deletion reuses the shared dialog. Repeat-calculation warnings are now Burmese.

- Translated the initial Calculate confirmation message into Burmese.

- Calculate warns when the selected schedule was calculated before, including after goal edits. Yes recalculates using current saved goals; No/Escape cancels.

- Results Calculate now asks for Yes/No confirmation. Yes records the current saved goals for report access; No or Escape cancels. Goal entries still save on blur or Enter.

- Updated the pending results message for the three inline sales reports to “အတွက် ဂိုးရလဒ်များ မတွက်ရသေးပါ”, retaining the schedule date.

- The summary workspace keeps the area below its controls blank. View opens a separate PDF dialog. The existing print preview uses the same filtered saved sales. Unavailable settlement amounts show a dash.
- Verified generation and modal dismissal for all four empty reports in headless Edge, plus lint and build.
- Results > Calculate now enables the first three summary reports for the selected schedule. View and print check every requested schedule. Daily Sales is independent. Settlement figures remain unavailable.
- Removed the slip range, zero exclusion and Dot Print controls from Daily Sales. Daily Sales includes all slip numbers and zero totals.
- View now displays a paginated, resizable bottom table for the three results reports after Calculate. Daily Sales retains the standalone PDF dialog. Changing filters clears the table.

- Matched the Daily Sales PDF to the seven-column portrait reference with customer totals, payments and a red balance. Checked a 27-row sample layout in Edge and tested account, date and mixed-slip totals.

## Local operator accounts and machines

- Implemented စက်ကိုင်များ and စက်များ lists with search, pagination, selection and New/Edit/Delete dialogs matching the references. User Name and Password accept a single character or digit; repeated passwords must match. Editing can retain the existing password without revealing it.
- Added first-run account/machine setup, login, remembered machine selection and Logout / Switch account from main and standalone screens. Operators and machines have independent stable IDs: any active operator can use any active machine. No predefined accounts or passwords are installed.
- Passwords are stored as salted PBKDF2 verifiers, not plaintext; tab sessions contain only identity IDs and a credential version. Password changes invalidate older sessions. Current operator/machine deletion is blocked; other deletions deactivate identities so historical IDs remain usable.
- Saving a sale stamps the logged-in operator and selected machine. Editing/deleting logs the acting operator/machine separately while preserving the original creator on the slip. Old unassigned records remain unassigned. Account switches discard unsaved drafts only after logout confirmation.
- Slips and Sale Log display and filter operators/machines. All four Reports support the same filters; printed report subtitles include selected identity scope and the second report shows saved machine names. Receipts include saved Host and Operator names.
- Server/API work and actual shared-PC synchronization are deferred at the user's request. This phase runs against browser-local storage through isolated identity services.
- Verified one-character credentials, CRUD, all nine combinations of three operators and three machines, saved attribution, audit actors, identity filters, historical names and revoked sessions with scripts/check-identities.mjs. Existing report, commission and receipt checks passed. Checked machine list, operator dialog and login screen in isolated headless Edge profiles. Lint and build passed.

## Actual settlement report amounts

- Applied the confirmed formula across detail, slip and customer reports: gross stake + saved commission + house gain less the winning fee on that gain only; losses subtract the loss without a winning fee. Unit counts remain in their own column.
- Verified 100 units at 1,000 with +10%, 2% commission and 5% winning fee gives 111,500; -10% gives 92,000. Customer win/loss buckets follow outcome percentages; printed totals use the same actual amounts.
- Validation passed: report regressions, commission checks, identity/filter checks, lint and production build.

- Win Lose report ?????? now displays as an integer in the table, print preview and footer totals. Underlying amounts retain their precision. Validation: report checks, lint and production build.

- Win Lose print documents now explicitly format payment rows and the payment footer as integers during document preparation. Original cents are summed before display rounding; regression checks cover fractional payments and unchanged source data.

- Daily Sales commission now displays as an integer in customer rows and grand totals, including preview, print and PDF output. Cent-based aggregation remains unchanged. Report checks, lint and build passed.

- Sales now prompts in Myanmar with Yes/No before saving when the selected account is $CASH and payment differs from the total amount. Yes resumes the existing goal-warning/save flow; No or Escape closes only the prompt and preserves the current draft and inputs. Matching payments and other accounts retain the existing flow.
- Validation: lint and production build passed for the cash payment confirmation.

- Changing a slip customer now applies the destination account's configured Body/Goal commission to transferred lines and reprices their net amounts from the original gross stake. Daily Sales therefore reflects the new commission and amount. Actual received cash, winning-fee snapshots and original IDs are preserved; revision history records before/after values. Same-account saves preserve existing rates.
- Regression checks cover Body/Goal transfers, Daily Sales rows/totals, legacy price recovery, preserved cash/history, unchanged-account saves and rejected transfers.
- Validation passed: commission/transfer regressions, result reports, identity/filter checks, lint and production build.

- Corrected signed bettor wins across detail, slip and customer reports. Result report regressions passed for a 100,000 stake with 5% fee and 2% commission at both -100% (-96,900) and -20% (-21,000), including checks for totals and missing fees.

- Updated Report Details grid and print formatting and isolated its net result calculation. Verified full, partial and zero outcomes, report totals and unchanged slip/customer calculations. Result and identity tests, lint and production build passed.

- Corrected negative Report Details rows to deduct winning fee minus commission on the full or partial result. Verified a 5% fee and 2% commission give -48,500 at -100% and -29,100 at -60% on 50,000.

- Updated $CASH detail settlement to ignore commission. Verified positive and negative full and partial results, calculated fee precedence, legacy stake recovery and printed totals.

- Reproduced the six-row report total of -28,400 with blank $CASH settings. Verified the shared 5% default gives -25,400 and explicit zero still gives the original cash amounts. Report tests, lint and production build passed.

- Applied the cash fee default to new sales and repeated calculations. Verified fee changes, repeated calculation, snapshot stability, blank and explicit zero settings. Report and commission checks, lint and build passed.

- Commission inputs display 0 for missing or cleared rates. Verified legacy blanks, saved zero rates, full sale amounts, Body and Goal slip transfers and Daily Sales totals. Commission and report checks, lint and production build passed.

- Win Lose now lists $CASH first and other accounts alphabetically. Verified numbering across dates, slip range filters and preserved slip numbers. Report checks, lint and production build passed.

### Late sales in Sale Log
Staff can mark matches ended in Results. Subsequent saves appear under အချိန်ကျော်မှထပ်ထည့်ထားသောပွဲစဥ်များ in ပြင်ဖျက်မှတ်တမ်း. Existing sales are unchanged.

### Automatic End marks
Confirming တွက်ရန် checks End for scored fixtures, including explicitly entered zeroes. Untouched rows stay open on repeated calculations.

### Report date ranges
All report headings use an em space before “to” in preview, print and PDF.

The detail report label and printed heading now read အလျှော်စာရင်း.

### ထိုးသားစာရင်း
Added a paginated, printable line report with date and customer filters, direction arrows and selectable rows.

ထိုးသားစာရင်း uses filled direction icons in the grid and printed report.

Down arrows use blue across Sales, Slips, Sale Log and reports to distinguish direction from a win.

### Laptop layouts
Compacted the ribbon, Sales, Slips and report filters. Match and team controls wrap, and the Results website remains available on narrow screens. Checked control bounds in Edge on 11 routes at 1366×768, 1280×620, 1152×648, 1024×600, 900×540 and 800×520 with a fresh profile.

### ပြိုင်ပွဲစာရင်း
Added date, fixture and market filters, two paginated sales tables, unit totals and the difference under the larger side.

The ribbon keeps a 132px field width in compact mode so the full schedule date fits beside the dropdown arrow.

Wide windows above 1280 CSS pixels retain desktop ribbon sizing even at low heights. Short windows keep workspace scrolling.

### Message Extra Units
Added the scheduled match checklist, live message preview, copy action and PhoneNo dialog. Both send actions prepare a draft for the device SMS handler. Delivery requires a compatible app and user confirmation.

### Reports Session
Added the current machine, operator, login date and time, confirmed End Session and a separate Exit button. Older sessions display a dash until the next login.

Logout warning text wraps inside the dialog even when opened from the single-line session badge.

Logout warns about unsaved sales only while temporary sales rows remain. Saving or removing the last row restores the standard confirmation.

### အရောင်းပြောင်း
Renamed the Reports ribbon entry and added a paginated sale detail grid with match, market, account and local save time filters. The selected row supports inline changes, cancellation and audited saving.

### Settings ဖိုင်ရှင်း
Added the Clean Database dialog with schedule range selectors, range validation, file browsing and close controls. Cleanup, additional options and restore are disabled pending their business rules and backup format.

Renamed the Settings printer button and page title to ပရင်တာ.

### Settings ပရင်တာ
Added the Printer Setting dialog, eleven configurable slip fields, per-field fonts, company name and position settings. Update stores local receipt preferences. Physical printer selection remains in the print dialog.
