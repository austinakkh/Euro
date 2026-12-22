# Architecture decisions

## Shared schedule selection and match views

- Keep the active schedule in React context above both route layouts. The ribbon, matches, Sale and goal-results screens use the same date; opening Sale no longer resets the selected schedule. Initial selection still comes from the latest stored schedule.
- Continue using matchService and teamService as the data access boundary. Do not copy match or team records into a second data store. Original team IDs remain the join keys.
- useScheduleMatches reads the schedule and team records when its screen mounts, builds a team lookup map, and limits rendering to 100 rows per page. Schedule-keyed workspaces reset pagination and selection when the schedule changes. Returning to a screen reloads current service data; no polling or background work is added.
- Share schedule context, data lookup and match time formatting without new dependencies. Goal results remain lazy loaded.
- Scores and betting extras are absent from the current Match model. Display unavailable values as an em dash rather than inventing results or calculation rules. Existing End/Close flags remain read-only.
- The optional results website is user supplied, accepts only HTTP(S), and is displayed in a sandboxed iframe with a separate-browser link. Embedding depends on the destination site's policies. No automatic scraping or result import is performed.
- Results printing uses the browser print dialog and prints the currently displayed page.

## Sale table sizing

- Size Sale match columns as percentages of the available panel width instead of imposing a fixed minimum width. Keep fixed table layout and ellipsis for long text to avoid horizontal overflow while preserving vertical access to records.

## Commission settings

- Open the lazy-loaded Discount dialog from the Commission ribbon button using a native dialog for modal focus and keyboard behavior. No route change is needed.
- Isolate discount persistence and numeric validation in discountService. Store entered values per stable account ID separately from match/team records, without applying unconfirmed sales calculations.
- The current UI has only $CASH; customer management integration is deferred. New rates are blank until entered. Save uses two decimal places, Refresh restores persisted data, and Close discards the current form.

## Customer setup and account identity

- Keep confirmed customer fields (name, phone, customer/dealer type) behind customerService with local storage, consistent with existing mock services. Preserve phone numbers as strings. Use crypto.randomUUID for new stable IDs; existing imported table IDs are unaffected.
- Customer Setup is a lazy-loaded native modal launched directly from the ribbon, preserving the underlying route and schedule. No dependency or background process is added.
- Discount account discovery now reads saved customers on dialog open instead of a fixed $CASH-only list. Settings are keyed by stable customer ID, with the existing $CASH identity preserved. Opening the dialog again refreshes its customer list.
- The confirmed type choices are ထိုးသား (customer) and ဒိုင် (dealer). No authentication, password fields, customer deletion, or sales calculation behavior is introduced.

## Goal result persistence

- Store homeGoals and awayGoals as optional non-negative safe integers on the existing Match model. Optional fields preserve compatibility with saved matches; the entry UI uses zero for unset fields without implicitly writing a result.
- updateScore reads the latest records and patches only one score field by match ID, preserving other fields and schedules. Existing match editing already spreads the original record and retains result fields.
- Goal cells commit on Enter or blur, cancel on Escape and restore the persisted value after failed writes. Results use the shared hook's explicit refresh after a successful score update; no polling is added.
- The goal-results desktop split is 68/32 in favor of the match table. Narrow screens retain the existing single-panel behavior.

## Goal entry focus management

- Keep Home goal input references by match ID. Enter advances through the full schedule order; a pending target ref restores focus after pagination renders the next page.
- Track the last committed score in each input to avoid duplicate writes when Enter triggers blur. Advance focus only after a successful commit; selecting the input value on focus supports fast replacement with keyboard entry.

## Revised goal entry sequence

- Maintain Home and Away input refs per match. Successful Enter from Home targets the same match's Away input; Enter from Away uses the existing next-match/page logic.
- Explicit click selection supports replacing saved values, with no save-triggered focus effects. Ignore repeated Enter keydown events to prevent unwanted rapid navigation.

## Sale session drafts

- SalesWorkspace owns the selected match/team, Payment input ref, entered units and temporary entries. Team buttons and form dropdowns share the same selection callback; it focuses Payment directly in response to the user event.
- Enter in Payment adds an in-memory entry through createTemporarySaleItem. Separate validation/snapshot logic from rendering; preserve original match/team IDs and capture displayed names/HDP at entry time. Positive payments accept up to two decimal places. Units remain explicitly entered, with no inferred conversion formula.
- Temporary entries are not written to local storage or the match service. Closing/unmounting Sale discards them. Draft removal and pagination are local UI operations; permanent sale persistence and settlement remain unimplemented.
- Aggregate payments using integer cents. Odds/discount fields without confirmed rules display an em dash; the entered payment is explicitly labeled Payment in the temporary table.

## Over/Under selection identity

- SaleSelection is a discriminated union: Body identifies a specific team, while Over/Under identifies a match-level choice with no team ID. Both reuse the existing Payment focus and temporary-entry workflow.
- Draft rows snapshot the selected kind and its corresponding line (HDP for Body, O/U for Over/Under). No outcome or payout calculations are introduced.

## Editable Sale odds

- SalesOddsInput handles direct entry, text selection and commit/cancel keyboard behavior. Shared formatMatchOdds validates and normalizes odds at the service boundary and in Match Management.
- Odds edits patch only the chosen match field, refresh the Sale match table and notify the parent workspace to refresh its dropdown data/selection.
- Resolve the current match from the service both on selection and before draft creation to avoid stale event closures or selections snapshotting old odds. Existing draft snapshots are immutable and are not repriced by later changes.

## Odds-first Sale entry and confirmed commission formula

- The workspace owns the three entry odds fields (line, adjustment, multiplier) separately from saved match odds. Selection populates the fields; temporary entries snapshot these overrides, the direction, score, account ID and applicable commission. Changing selection or shared match lines does not reprice prior entries.
- Focus moves only in response to explicit user actions. An object-valued focus request lets a layout effect select the updated odds/payment text after React commits, without repeatedly stealing focus during normal editing. Enter ignores repeated keydown events and IME composition.
- Unit Enter validates input and computes Payment from the selected account's saved Body or Goal commission: units × unit price × (1 − commission / 100), rounded to cents. This exact formula and exclusion of the separate Discount field were confirmed by the user. Unconfigured rates use zero; storage errors block entry/calculation.
- Unit price is shared alongside schedule selection above both route layouts so Sale uses the current ribbon value. Payment can be manually corrected before the in-memory transaction is added.
- Favorite-team direction follows the existing homeFavorite flag, defaulting to the home team for legacy matches, consistent with current red/blue rendering. Over/Under are independent match-level choices.
- User requested that further testing stop and will perform browser verification themselves.

## Unit field assignment

- The second Unit field is the editable source for units used in transaction snapshots and payment calculation. The first Unit field is read-only; no new calculation for that field is assumed.
- Attach the existing Unit ref and Enter handler to the second field, and omit read-only numeric fields from sequential keyboard focus.

## Persisted Sale batches and net Unit balances

- salesService stores batches under a schedule-specific local-storage key (euro_mock_saved_sales:<date>), separate from matches and account commission settings. Batch records preserve stable transaction IDs, account IDs, match IDs, direction, per-entry odds, Units, Payment and commission.
- Validate existing records and pending items before any write. Save appends an entire batch through one storage write; only a successful return clears UI drafts. Transaction IDs make retrying an already saved batch idempotent. No server/database or background synchronization is introduced.
- Aggregate saved Units by match and market across all accounts in that schedule: Body upper minus lower; Goal Over minus Under. Drafts are excluded. Saved Unit totals refresh on entering Sale and after pressing Save, with arrows indicating the remaining side and zero for a balanced market.
- Body and Goal commission rates remain independently configurable. The user's reference confirms a third standalone Discount (အလျော့) input in the settings dialog. Store it per account using the existing discount property, validate percentages from 0 to 100 and normalize saved values to two decimal places. Existing blank discounts remain readable. Applying the standalone discount to Sale calculations awaits confirmed rules.
- The user explicitly requested no further testing; validation is left for their manual review.

## Balance display convention

- User-confirmed suffixes are fixed by market, not direction: (H) for Body and (O) for Goal. Use the absolute saved Unit balance; red indicates upper/Over, blue indicates lower/Under and black indicates zero. Titles also explain each direction.

## Corrected balance status convention

- The user's latest correction supersedes fixed suffixes: positive balances use (H) for Body and (O) for Goal; negative balances use (L) and (U), displayed as positive magnitudes in blue. Zero defaults to black 0(H) / 0(O).

## Deferred-payment zero values

- Sale Units and Payment are non-negative rather than strictly positive, following the user's confirmed allowance for zero Units and deferred payment. Enforce the same rule at draft creation and saved-record boundaries so zero-valued records can be saved and reloaded.
- This only relaxes numeric validation; it does not implement settlement, debt calculation or collection rules for the next day.

## Temporary-entry focus boundary

- Successful temporary-entry creation ends the keyboard entry cycle: remove Payment focus and clear pending focus. A subsequent team/market selection explicitly starts the next cycle; this supersedes the earlier automatic return to odds after adding a row.

## Reference Sale workspace proportions

- Allocate 44% of desktop width to temporary transactions and 56% to the match table. Use the reference transaction column set; retain payment data independently of its visible columns.
- Place the local remove control in the existing leading indicator cell so it does not consume a separate column. Match the totals strip's column proportions to the transaction table.

## Reusable column resizing

- useResizableColumns and ResizableTableHeader implement pointer-captured header-border dragging plus keyboard width adjustment, without a grid library or document-wide listeners.
- Resize the adjacent column in the opposite direction, normalize the measured widths to percentages and preserve the table's total width. Per-column minimums protect match input readability. Store only layout preferences in separate local-storage keys for Sale matches, temporary transactions and goal results.
- Limit drag-driven React updates to animation frames and cancel any pending frame on unmount. No ongoing timers or background work are added. The temporary-list footer uses the same widths as the table so its Unit total remains aligned.

## Upper/favorite team changes

- The user confirmed that right-click changes which existing team is upper/red, rather than replacing a match team. setFavoriteTeam validates membership and patches only homeFavorite using the latest stored match data.
- Refresh the match list and the active selection after a favorite change without moving entry focus or resetting per-entry odds. Previously created draft/saved entries retain their recorded direction and odds; new entries use the current favorite flag.
- Lower Body balance labels now use (A), superseding the earlier (L) convention. Goal status labels remain (O)/(U).

## Sale slip storage and navigation

Each successful Sale batch is one slip. The lazy /slips route sits outside MainLayout like /sales. It reads the same schedule-scoped snapshots as Sale. Slip numbers use the one-based append order within a schedule before filtering. UUIDs remain the stored IDs. Amount sums line payments in cents. The received payment is stored independently as paidCents, with balance derived at display time. Account filters select entire slips.

The authorized one-time startup cleanup scans only euro_mock_saved_sales: keys and removes batches without paidCents across all schedules. The euro_sales_slips_v1_initialized marker is written after completion. New-format slips survive retries. Other data is untouched. Match balances are derived from the remaining batches.

## Saved slip revisions

Slip changes use schedule, batch UUID and item UUID. Revisions read current local data and persist the whole schedule in a single write after validation. Surviving slips retain their numbers, with initial numbers derived from append order for existing records. Removing the last item removes the batch.

Sale records the unit price on new calculated lines. For older lines or manual amounts, the editor derives an effective price from the saved amount, units and commission. A 100% commission without a known price cannot be reduced safely. Odds edits change only the saved line. Unit and commission edits recalculate the line amount. When the slip amount changes the received payment resets to the rounded total, including for previously manual payments. Sale reads match balances from the revised saved rows.

## Slip number continuity

Each schedule stores its highest deleted slip number before removing a slip or its final detail. New numbers advance past both the highest surviving number and the highest recorded deletion. Earlier deletions without a stored record cannot be reconstructed.

## Results viewport pagination

Results uses the shared 100-row schedule pagination and vertical table scrolling, following the user's clarified direction. Fit the table to the panel width without horizontal scrolling; resize columns within the available width. Show pagination only above 100 matches. Keep the four reference footer actions visible; Print and Exit work, while Lock and Calculate await confirmed business rules and remain disabled.

## Report presentation shells

The third report (ငွေစာရင်းရှင်းတမ်း) uses only schedule range and account filters with Preview, Print and Exit actions, following the user's specific reference. It omits slip range, the zero-exclusion checkbox and Dot Print.

Report range dropdowns read existing schedules from scheduleService and use their ISO date values, matching the ribbon. They do not create schedules or allow arbitrary dates.

Report tables reuse useResizableColumns and ResizableTableHeader with a separate preference key per report index. Remount the workspace table on layout changes so different column counts and stored widths remain isolated. Preview reads the same saved proportions without showing resize handles.

The report control panel stays visible across report types and empty states. Prevent the panel from shrinking when table content grows. Hide slip range filters and the totals checkbox only for the first report (အလျှော်စာရင်း); show them for the other three reports. Show All/Choice print scope only for the second report (လက်ငင်းအလျှော်စာရင်း); Choice stays disabled until record selection is implemented. Keep the date range, account filter and action buttons; printing opens the full report preview.

The lazy reports/summary route implements the user's reference layouts without reading financial records or introducing settlement rules. Shared column definitions drive the empty workspace tables and A4 preview. Filter values stay in component state; account and slip options remain All until report data integration is confirmed. Preview uses a native modal dialog, CSS zoom and browser printing without new dependencies. Only one empty preview page is needed; no historical customer data from the reference photos is copied.
## Slip reference metadata columns

The four-filter toolbar includes machine and operator dropdown shells with All as the sole option, since the app has no source for these records or saved slip associations. Schedule and customer filtering remain active.

Slip summary/detail heights use a pointer-captured horizontal separator and grid fractions. Persist only the split percentage in euro_ui_slips_split_v1 on drag completion or keyboard adjustment. Keep both panels at least 90px high; no global listeners or new dependencies are required.

The summary exposes operator and machine columns with em dashes until metadata capture is confirmed. Money User displays a checked, disabled checkbox on every slip at the user's request; it is a UI placeholder and has no stored value or business effect yet. Commission details continue to use the saved line commission rather than current customer settings, per user confirmation.

## Sale goal-result save confirmation

Sale checks latest schedule matches at Save time rather than relying on displayed default 0-0 or draft score snapshots. A stored homeGoals or awayGoals triggers a native modal for affected draft matches only, with Cancel focused by default. No sale is persisted before confirmation. This adds a warning only; it does not introduce settlement or merge calculations.
## Public reference data builds

Track only the three user-approved public team/league CSVs. Generate ignored mock JSON using the existing validated converter during predev/prebuild so a fresh checkout can build without private local files. CSVs remain build inputs, not browser-fetched files; original IDs and relationships are preserved. Demo writes remain browser-local.
## Commission entry and winning-fee semantics

The user's latest interaction rule supersedes live entry previews: Amount and default Payment derive from committed temporary rows, not Units text while typing. Enter on Units validates, calculates commission and appends the row; only then do totals change. The customer/dealer native select receives initial focus so keyboard type-ahead works immediately.

Body and Goal commission are account-specific percentages deducted from the entry amount immediately; they are independent of the stored discount property, which represents အကောက်. Sale displays the commission-adjusted amount and default payment during entry, reverting to draft totals after adding the row. A pending entry preview is excluded when saving existing drafts.

New lines snapshot winningFeePercent for အကောက်. Absence on legacy lines means unknown, not the customer's current rate. Validation accepts legacy absence and rejects invalid new percentages. Existing slip edits preserve this snapshot through object spreads.

calculateSalePayout accepts integer-cent stake/profit and an explicit win/tie/lose outcome. Deduct the saved fee percentage from positive winning profit only; keep the stake separate, return the stake for ties, and return zero for losses. This function is not an automatic settlement engine or connected report result: odds-to-outcome, Goal and negative-adjustment rules still require confirmation.
## Sale options, time visibility and receipt output

Store only printAfterSave and hideByTime in euro_ui_sales_options_v1. SalesActions uses a native popover so scroll containers do not clip its menu, with inactive placeholders for completion hiding and phone delivery.

Match visibility compares validated local matchDate (fallback scheduleDate) and time against the current clock before pagination. Both the Sale dropdown and table receive the same clock/filter. A timer targets the next future kickoff; window activation also refreshes the clock. This is a visibility preference, not record deletion or settlement.

PDF output uses the browser print destination, without a PDF library or silent printer configuration. After a successful save, read back that exact batch by transaction ID and render a print-only body portal. This preserves recorded odds/units and does not print the Sale workspace. No receipt is produced for a rejected or cancelled save. afterprint removes the portal; cancelling print leaves the saved sale intact. Host metadata is explicitly unavailable rather than fabricated.

## Slip revision history

Sales storage accepts the original per-schedule array. After the first revision, a single localStorage write stores active batches and history together. Each entry contains the previous slip, change and timestamp. The report walks entries backwards by slip ID to recover each result from the next snapshot or active slip. Deleted slips stay out of active totals. History is local to this browser and subject to storage limits. Earlier changes cannot be reconstructed.

Slip dialogs submit a single revision per save. Customer changes replace account IDs across the slip while preserving saved pricing. Detail edits validate the combined fields before repricing once. The log compares snapshots for field labels and retains support for earlier single-field revisions.

Report previews read active slips on request. PDF pages use browser-shaped Burmese text rendered to JPEG and packaged locally as A4 portrait pages. This preserves glyph shaping without a font dependency. Text in these PDFs is image-based. The preview releases its object URL on close. Mixed-account payments remain unallocated when filtering to one customer.

The Results Calculate action stores a per-schedule snapshot of fixture IDs, teams and scores in localStorage. Report access compares current values against that snapshot. This records the user action independently of any future financial settlement.

Daily Sales groups lines by account ID over the selected schedules. Gross amounts use saved unit prices or, for net-only entries, the inverse of the recorded commission discount when possible. Commission is gross less saved net. A filtered partial slip has no identifiable received payment, so paid and balance display a dash.
