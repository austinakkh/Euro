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

Confirmed detail-report settlement now lives in resultSettlement.ts, separate from report formatting and storage. Body compares the upper team's goal difference to the saved handicap; Goal compares total goals to the saved line. Above/below the line gives upper +100/-100 gambler percent; equality uses the signed adjustment. Lower reverses the gambler percent and report signs reverse again for the house. Saved direction preserves the bet's upper/lower position. The saved payment is the stake basis, already adjusted for per-entry commission; commission is not charged twice. Returned payment includes remaining stake and positive winnings less the captured winning fee. The user confirmed that အဆ is ignored. Integer cents and existing payout fee rounding are used. No current account fee is substituted for an absent historical winning fee. This supersedes the earlier lack of confirmed Body/Goal outcome rules for the first report only; summary report formulas remain unconfirmed.

The repeat-calculation warning checks for an existing schedule snapshot, independently of whether current scores still match it. Yes replaces that snapshot with current saved goals; cancellation preserves it.

Modal styling uses native CSS and existing Lucide icons without animation or new dependencies. ConfirmDialog accepts an explicit tone and optional error; MessageHeading adds a text label and icon so meaning does not depend on color. SaveConfirmation uses success and deletion uses danger. Shared CSS also finishes existing form dialogs while preserving behavior.

Calculate uses a reusable native confirmation dialog with No initially focused. Only Yes calls the existing snapshot service, which reads current persisted goals after the active score input commits on blur. No and Escape leave report readiness unchanged. Financial settlement rules remain pending.

Daily Sales groups lines by account ID over the selected schedules. Gross amounts use saved unit prices or, for net-only entries, the inverse of the recorded commission discount when possible. Commission is gross less saved net. A filtered partial slip has no identifiable received payment, so paid and balance display a dash.

Detail report printing uses a separate formatted copy and explicit column widths. Its amount total sums integer cents from the current filtered report; any unavailable amount makes the total unavailable. Formatting preserves settlement signs and payout semantics. CSS repeats the table header, avoids splitting rows and keeps the final total/footer together. The existing native print dialog handles PDF export.

SearchableSelect exposes an optional onEnterConfirm callback for Match entry navigation. It fires only after Enter confirms a valid highlighted option or an existing selection; mouse selection retains focus. MatchDialog owns the focus sequence, keeping other selectors' behavior unchanged.

The revised New Match sequence begins with the native time input after showModal(), preserving hours/minutes/seconds entry without a custom picker. Enter advances from a nonempty valid time to Home Team; existing team and odds Enter navigation follows.

Fixture create/update share a service-level team-availability check scoped by scheduleDate and original team ID, across both Home and Away positions. Update excludes its own fixture ID. This replaces the previous exact-pair/time duplicate check; no existing records are automatically merged or removed.

matchOdds.ts owns parsing and canonical formatting: signed adjustment-only entries such as -70 and parenthesized (-70) imply a zero goal line, formatted without a leading zero. Legacy 0(-70) remains accepted. Sales draft parsing, Match editing and result settlement consume the shared numeric parser rather than assuming a mandatory leading digit.

Latest odds display requirement supersedes compact formatting: always include the goal line, including zero (0(-70)). Signed input such as -70 remains shorthand for that value; both representations remain parseable.

All Reports use ReportPages for preview and native Print / Save PDF output. After document fonts are ready, an invisible unscaled A4 sheet measures heading, header, rows and final totals. reportPagination produces contiguous row ranges using the available height; the measurement DOM is then removed. Zoom changes only the flex-wrapped sheet gallery, not pagination. Print resets zoom and emits one 190 × 277 mm content area per A4 sheet with 10 mm page margins, repeated headers and a single final summary. This supersedes the embedded Daily Sales PDF preview; reportPdf remains available for existing direct-generation callers.

The second report uses a tableFooter descriptor for its three aligned amount totals and reference footer label. winLoseReportPrint sums existing filtered numeric cells in integer cents; it does not infer missing settlement or balance formulas. ReportPages measures this entire block and places it only on the final page.

The user has now confirmed the second report's formulas. slipSettlement sums each line's gross stake minus returned stake/profit after winning fee, minus commission on that gross stake. Gross stake uses saved units × unit price or the inverse of the saved commission discount for legacy net-only entries. Received cash is the batch paidCents and is subtracted only when producing ရ/ပေး; a filtered portion of a mixed-account slip has no allocated received payment. resultSettlement accepts an explicit integer-cent stake for this report while retaining the first report's existing payment basis. Saved rates are used; no current account settings or zero defaults replace unknown historical values.

Confirming Calculate materializes missing score fields as the zero displayed in Results, validates all selected-schedule scores and records readiness against those persisted values. Other schedules are not normalized. Historical winning fees are not inferred; explicitly saving Edit Slip Detail now captures the fee entered, including zero.

Report amount integer formatting is a presentation-only utility shared by inline tables and paginated paper cells. It targets နိုင်/ရှုံး ပမာဏ and ရ/ပေး and their totals, accepting both raw decimals and comma-formatted print values. Computation and footer aggregation still use original cents before rounding the display; no persisted amounts are changed.

customerSettlement aggregates signed, commissioned house results per bet line into separate customer win/loss buckets, then subtracts original received slip payments to produce the statement balance. Cash is accumulated once per single-customer slip; mixed-account slip cash has no known allocation. Groups span the currently filtered schedules and slip range using stable account IDs. Unknown result data invalidates the win/loss totals while known cash remains displayable. The customer print footer reuses reportWithTotals for cash and final-balance columns, without summing already-rounded displayed values.

Detail amounts now use settleHouseLine, the shared signed house result used by slip/customer aggregation. It recovers the gross stake and computes stake minus gambler payout minus saved commission. Thus full house wins show positive stake (less commission), and house losses show negative winning profit after the captured fee and commission. Original received payments affect slip/customer balances only. This replaces the earlier first-report display of gambler payouts and its separate payment basis.

The latest recalculation requirement supersedes always using the original captured winning fee. Calculate now stores current configured account winning fees together with the fixture snapshot in the existing readiness record, in one write. reportRows applies these fees to temporary report copies across all three result reports; commission remains the saved per-bet rate. Changing settings takes effect on the next confirmed Calculate, without revising sales/history. Legacy array snapshots and accounts without a configured fee fall back to the original captured fee. Unconfigured historical fees remain unknown.

## Operator identity and machine attribution (local phase)

identityService is the data boundary for stable operator/machine IDs, credential verification, first-run setup and tab sessions. Operators are separate from customer/dealer accounts and are never bound to one machine. The login-selected machine is remembered for this browser. IdentityGate wraps the app, remounting all workspaces on account/machine changes so drafts cannot cross sessions. A visible session badge offers confirmed logout on main, Sale, Slips and Sale Log screens.

The existing Web Crypto PBKDF2 API uses a fresh random salt and SHA-256 to derive stored password verifiers. Per the user's requirement, credentials accept one character. Public identity lists expose only ID, name and active state. No plaintext password is persisted or prefilled on edit. Sessions contain IDs/version only; password edits change the version. No polling or new dependency is introduced.

SavedSaleBatch optionally extends RecordIdentity, preserving compatibility with legacy records. salesService reads the current session at Save time and snapshots operator/machine IDs and names. Revisions preserve creator metadata and record a separate editing/deleting actor. In a configured installation, unauthenticated sales writes fail before mutation. Before identities exist, legacy service-only demo fixtures remain compatible. Deactivation retains referenced IDs; name edits do not rewrite historical snapshots.

matchesIdentity is a shared filter predicate for Slips, all four Reports and revision history. Report calculations filter whole slips before grouping/totaling, preserving cash allocation and settlement semantics. Old records without metadata appear under All, with a dash for unknown identity; they are not attributed to whoever next logs in.

This phase intentionally remains browser-local, as requested. It does not implement or validate a shared database, backend API, cross-PC authentication or synchronization. A future backend must own authentication/session enforcement and stamp actor/device identity rather than trust client-supplied IDs; the UI and metadata boundary are prepared for that integration.

## Actual report amount formula (supersedes net house results)

settleHouseLine now returns the actual amount including gross stake: stake + commission + signed house gain - fee on positive house gain only. A 100,000 stake at +10%, 2% commission and 5% fee returns 111,500; at -10% it returns 92,000. Saved unit price (or existing legacy inverse-commission recovery) supplies the monetary stake. Missing fees prevent pricing positive gains only. Detail, slip and customer reports share this function; received cash is still subtracted separately for balances. Customer outcome buckets use housePercent rather than the sign of the actual amount, since a losing line can retain principal. Recalculated fees still use the confirmed Calculate snapshot without modifying sales records.

The shared report cell formatter also treats ?????? as an integer display column, keeping inline rows, printed rows and totals consistent while preserving original values for calculations.

winLoseReportPrint prepares integer payment cells and the payment total directly in the output document, in addition to shared rendering formatting. Totals aggregate original cents before any display rounding, and saved/source rows are preserved.

Daily Sales formats commission with zero fraction digits in its shared cells builder, so rows and totals use integer display across all output paths. Commission is still calculated and aggregated in cents before rounding.

SalesWorkspace gates Save with the existing ConfirmDialog for a selected $CASH account whose displayed payment and amount differ in integer cents. Confirmation resumes the normal scored-match checks; cancellation only dismisses the modal. This is a UI confirmation and does not change persisted payment semantics or the data service.

Customer reassignment in changeSlip reads destination discount settings once and reprices each transferred line using its market-specific commission (blank means zero, consistent with Sales). The existing reprice helper uses saved gross unit prices or legacy inverse-commission recovery; an unavailable original price rejects the edit before storage mutation. Lines already assigned to the destination retain their captured rates. Reassignment preserves paidCents as actual cash and the existing winning fee; Calculate continues to own configured fee refresh. Daily Sales consumes the revised persisted amounts, and existing revision logging captures the transfer atomically.

### Bettor wins in result reports

For negative house percentages, settleHouseLine uses settleResult's payout less principal to obtain winnings after the fee. Commission applies to those net winnings for a full win and to gross stake for a partial win. The report records the negative sum of net winnings and commission. This supersedes the previous negative-line formula. Positive and zero outcomes retain their existing calculation.

- Report Details uses settleDetailLine with the shared gross stake and match outcome. Positive results deduct saved commission on the gain. Negative results deduct the winning fee minus saved commission from the loss magnitude before restoring the negative sign. Neither includes principal. Slip and customer reports retain settleHouseLine and may differ from the detail total.

- Report Details always uses zero commission for $CASH. Historical commission still recovers the gross stake when a legacy sale lacks a unit price. Only negative cash results use the winning fee.

- Sales reads the effective $CASH fee from discountService. Missing or blank means 5%, while explicit zero remains zero. Calculate stores explicit fees for all reports and snapshots the default separately for cash detail rows. Older object snapshots lacking a cash fee use the same detail default. Score-only snapshots retain captured rates. No existing sale is rewritten.

- The discount service represents blank and zero Body/Goal commission settings as the string 0. Sales and slip transfers convert these settings to numeric rates. Existing slip snapshots and winning fee settings remain independent.

- Win Lose sorts filtered rows across dates by displayed account name with $CASH first. Stable sorting preserves within-account order. Row numbers are assigned before pagination and printing, independently of saved slip numbers.

### Late sales
Results controls the match End flag. Sales capture ended lines once per new slip in the same write as the sale. These snapshots are independent of edit and deletion reconstruction. Mixed slips omit the whole-slip payment in the late snapshot.

### Result calculation and End
Score edits persist scoreEntered because calculation fills absent goals with zero. Legacy nonzero scores count as entered. Legacy 0-0 requires explicit input or manual End. Calculation preserves manual End and restores the previous match list on report write failure.

### Bettor report
The customer ribbon route shares the report page and detail settlement. Its separate row layout preserves slip numbers and uses the same column proportions for screen and paper.

Slips and the bettor report share SlipDirection for consistent arrow size and colors.

### Compact desktop layouts
Screen-only media queries adjust control spacing and wrapping. Wide tables retain independent scrolling and short workspaces can scroll vertically. Print layouts are independent of the viewport breakpoints.

### Match report
The lazy-loaded competition report groups active saved sale lines by team ID for Body and by Over or Under for goals. Saved direction is retained for each arrow. Totals include all pages and require no result settlement.

### Extra unit messages
Use the Sales balance calculation and shared H/A and O/U formatting. Each fixture has its own selection even at identical kickoff times. The SMS draft uses a validated recipient and encoded preview text. The report does not persist phone numbers or track delivery.

### Session report
Login and initial setup capture the start timestamp in tab-scoped sessionStorage. The report reads IdentityContext and uses normal logout. Sale attribution excludes the timestamp. Other machines require a shared session service.

### Sales changes
The report reads the active schedule and displays fixture odds separately from saved line values. It uses the existing slip detail revision path and checks the selected line against current storage before saving. Time filters include both endpoints and allow overnight ranges.

### Cleanup dialog
The Settings route reads the existing schedule list. The native file picker displays a filename only. No file contents are imported and no data is deleted.

### Receipt layout preferences
Local browser storage holds validated receipt preferences. Before the first Update, missing or invalid preferences use the original receipt style. Configured width and upper-left offsets are in millimetres and fonts use CSS pixels. The browser controls physical print destinations.
