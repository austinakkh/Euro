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
