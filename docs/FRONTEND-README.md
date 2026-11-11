# Agriva Frontend — On-call Playbook

## What this document covers

This is a one-page reference for the frontend that was built across 12 milestones (M1–M12) to integrate with the backend modules delivered over DR-1 through DR-8b. It does **not** replace the backend's own runbooks; it explains what happens on the client when the backend behaves in specific ways.

## Scope of the frontend build

| Milestone | What it delivers | Backend module |
|---|---|---|
| M1 | Foundation: feature flags, 3-section sidebar, 13 route stubs | (all) |
| M2 | Ingredients list + create + replenish | DR-2 |
| M3 | Forecasts list + create + details (handles 501 while Calculator A not wired) | DR-2 |
| M4 | Formulations list + create (CUSTOM + ALGORITHM) + details + soft-delete | DR-3 |
| M5 | Productions list + create + farm feed store card | DR-4 |
| M6 | Fishery ponds list + detail (tabs shell) + stock management | DR-1 |
| M7 | Poultry houses list + detail (tabs shell) + batch CRUD + status change | DR-8a |
| M8 | Feedings list + create (cross-module consumer picker) + filter | DR-5 |
| M9 | Fishery mortality + growth samples + treatments | DR-7 |
| M10 | Poultry mortality + weights + eggs + FCR | DR-8b |
| M11 | Bulk Excel uploads for 4 feeding streams + staging lists | DR-6 |
| M12 | Extended Templates page + Dashboard KPI cards + this doc | DR-2…DR-8b |

## Architecture quick-reference

### Module map (frontend)


## Feature flags

The frontend uses a **static map** (`FeatureFlagContext.jsx`) that mirrors the backend's `@ConditionalOnProperty` flags. There is no `/config/features` endpoint yet.

**To add a new flag:**
1. Add a key to `DEFAULT_FLAGS` in `src/context/FeatureFlagContext.jsx`
2. Wrap the UI element in `{isEnabled('module', 'capability') && <Component />}`
3. Document the corresponding backend property in a comment

**To disable a feature globally (emergency):**
1. Edit `DEFAULT_FLAGS` in `FeatureFlagContext.jsx`
2. Set `.enabled = false` for the module, or `.capability = false` for a specific feature
3. Rebuild + redeploy the frontend

**Better (when `/config/features` exists):** flip the flag on the backend, next frontend page-load picks it up.

## Common failure modes

### 1. Forecast creation returns 501

**Symptom:** Create forecast dialog switches to an amber "Feed demand calculator is not wired in" panel.

**Meaning:** The backend has no `FeedDemandForecaster` `@Primary` bean. `ManualDemandForecaster` is active.

**Fix:** Backend needs to add Calculator A as a `@Component @Primary` implementation. No frontend change needed.

### 2. Formulation creation returns 422 with `errors.ingredient`

**Symptom:** Red error panel shows ingredient name + required + available.

**Meaning:** Insufficient stock to compose the recipe (checked server-side under pessimistic lock).

**Fix:** Replenish the ingredient from the Ingredients page (M2). Or scale the target quantity down.

### 3. Feeding returns 422 with `errors.requested`

**Symptom:** "Insufficient feed in store" error panel.

**Meaning:** Farm feed store balance < requested quantity.

**Fix:** Run a production (M5) or check the Store card. The dialog refreshes the store automatically on failure.

### 4. Poultry batch shows "change status" but mortality tab is disabled

**Symptom:** Batch is `CLOSED` or `CULLED`. Record buttons are disabled with amber "not ACTIVE" note.

**Meaning:** Backend enforces ACTIVE-only for mortality and weight samples.

**Fix:** Change status back to ACTIVE if needed (M7).

### 5. FCR shows a note instead of a value

FCR is **computed on read** by `FcrServiceImpl`. It returns `fcr: null` + `note` when:
- Batch is not ACTIVE
- Multiple active batches exist in the same house (feed attribution is ambiguous)
- No weight samples recorded yet
- Weight gain is zero or negative
- No feed has been delivered to the house since batch arrival

**Fix:** Address the specific `note` — usually means record a weight sample or feed the house.

### 6. Bulk upload shows `staged_*` rows in `PENDING` forever

**Symptom:** Upload succeeded, rows show PENDING, nothing moves.

**Meaning:** Backend scheduler validator is not running, or its cron is paused.

**Diagnostic:**
1. Check backend logs for `StagedFeedingXValidator` activity
2. Check `/api/v1/feeding/staging/{stream}/stats` — is `PENDING` climbing?
3. Verify `agriva.feeding.bulk.enabled=true` in the backend
4. Verify `agriva.feeding.{stream}.validator.cron` is set (default `0 * * * * *`)

**Frontend is polling** every 8s while `PENDING + RETRYING > 0`. If it never stops, the backend scheduler is likely stalled.

### 7. Bulk upload shows `FAILED` with "Could not resolve consumer"

**Symptom:** Feeding staging rows fail with a validation error.

**Meaning:** The `consumer_name` in the Excel doesn't match a live pond or house display name.

**Fix:** Check the exact spelling in `/fishery/ponds` or `/poultry/houses` and re-upload. The display name format for a pond is `"Pond 3 – Tilapia, Catfish"` (en-dash, species list); for a house it's `"House A – BROILER"`. Bare names also work.

### 8. Sidebar shows a module but clicking it shows `FeatureNotAvailable`

**Symptom:** Page renders the `FeatureNotAvailable` component (blue shield icon).

**Meaning:** The `FeatureFlagContext` says the module is enabled, but the backend returns 404 (spring's `@ConditionalOnProperty` disabled it).

**Fix:** Update `DEFAULT_FLAGS` in `FeatureFlagContext.jsx` to match backend, or enable the flag on the backend.

### 9. Dashboard "Farm Operations" cards show `…` forever

**Symptom:** New feed store / ponds / poultry cards are stuck on the loading state.

**Meaning:** One of the three `useFetch` calls is failing silently.

**Diagnostic:**
1. Open browser DevTools → Network
2. Look for `/api/v1/feeding/store`, `/api/v1/fishery/ponds?page=0&size=1`, `/api/v1/poultry/houses?page=0&size=1`
3. If one 401s: token expired — should auto-refresh, check `AuthContext`
4. If one 5xx: backend issue — check the corresponding module's controller
5. If one 403: user's role can't see the module — should be filtered by the feature flag, check `DEFAULT_FLAGS`

## Data-integrity checks (SQL — read-only)

Run these against the production database to spot drift:

```sql
-- Farm feed store should equal sum of feed batches minus sum of feedings
SELECT
    f.id AS farm_id,
    COALESCE((SELECT SUM(quantity_on_hand_kg) FROM farm_feed_store WHERE farm_id = f.id), 0) AS store_kg,
    COALESCE((SELECT SUM(produced_kg) FROM feed_batch WHERE farm_id = f.id), 0) AS produced_kg,
    COALESCE((SELECT SUM(quantity_kg) FROM feeding_event WHERE farm_id = f.id), 0) AS consumed_kg
FROM farms f
WHERE f.deleted_at IS NULL
HAVING store_kg <> produced_kg - consumed_kg;

-- Poultry batch current_count should equal initial_count minus sum of mortality
SELECT b.id, b.current_count, b.initial_count,
       COALESCE((SELECT SUM(quantity) FROM poultry_mortality_record WHERE batch_id = b.id), 0) AS total_mortality
FROM poultry_batch b
WHERE b.current_count <> b.initial_count - COALESCE(
    (SELECT SUM(quantity) FROM poultry_mortality_record WHERE batch_id = b.id), 0
);

-- Pond stock should equal sum of stocked minus mortality
SELECT ps.id, ps.species, ps.quantity,
       COALESCE((SELECT SUM(quantity) FROM mortality_record
                 WHERE pond_id = ps.pond_id AND species = ps.species), 0) AS total_mortality
FROM pond_stock ps
WHERE ps.quantity < 0;  -- negative stock should be impossible; flag if any exist

-- Staged rows stuck in RETRYING > 24h should be investigated
SELECT 'staged_feeding_ingredient' AS tbl, COUNT(*) FROM staged_feeding_ingredient
WHERE status = 'RETRYING' AND next_retry_at < NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 'staged_feeding_formulation', COUNT(*) FROM staged_feeding_formulation
WHERE status = 'RETRYING' AND next_retry_at < NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 'staged_feeding_production', COUNT(*) FROM staged_feeding_production
WHERE status = 'RETRYING' AND next_retry_at < NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 'staged_feeding_event', COUNT(*) FROM staged_feeding_event
WHERE status = 'RETRYING' AND next_retry_at < NOW() - INTERVAL '24 hours';
```


---

## M12 Acceptance Checklist

| # | Check | Expected |
|---|---|---|
| 1 | `npm run build` | ✅ Compiles clean |
| 2 | Navigate to `/farm/templates` as MASTER | All 11 templates present |
| 3 | With `feeding.bulk` enabled — Feed Management section visible | 4 new cards: Ingredients / Formulations / Productions / Feedings |
| 4 | Disable `feeding.bulk` in FeatureFlagContext | Feed Management section disappears entirely (existing 7 still show) |
| 5 | Click **Download** on Feed Ingredients | `feed_ingredients_template.xlsx` opens with 7 columns + 2 sample rows |
| 6 | Click **Download** on Feed Formulations | Sheet has 7 columns + 2 sample rows, both CUSTOM mode |
| 7 | Download all 4 feed templates → upload each unchanged to `/feeding/bulk` | All 4 uploads queue successfully (rows will process or reject based on data) |
| 8 | Blue info note under Feed templates | "Formulations bulk upload only supports CUSTOM mode" clearly visible |
| 9 | Formatting notes section | Extended with new feed-related bullet points |
| 10 | Navigate to Dashboard as MASTER | New "Farm Operations" section above financial KPIs |
| 11 | All 3 modules enabled | Feed Store / Ponds / Poultry cards all visible |
| 12 | Feed store card shows `0 kg` + "Empty — no production yet" | Amber hint under the value |
| 13 | Produce a batch in M5 → back to Dashboard | Feed Store shows `X kg` + bag count |
| 14 | Create 2 ponds → back to Dashboard | Ponds card shows `2` and "ponds on this farm" |
| 15 | Create 1 house → back to Dashboard | Poultry card shows `1` and "house on this farm" (singular) |
| 16 | Disable `poultry` flag in FeatureFlagContext | Poultry card hidden; other 2 still show |
| 17 | Disable `fishery` flag | Ponds card hidden |
| 18 | Disable `feeding.production` flag | Feed Store card hidden |
| 19 | Disable all 3 | "Farm Operations" section header disappears entirely |
| 20 | Log in as ADMIN (no farm) | Dashboard loads — but Farm Operations cards may show 0 (no farm) — expected behavior |
| 21 | Log in as SUB_USER | Farm Operations cards visible (read-only) |
| 22 | Network tab: with a module flag off, no request is fired for it | Zero 404s, zero requests to disabled modules |
| 23 | Existing financial KPIs / charts / productivity / tables | **All unchanged** — no visual regression |
| 24 | Admin sees farms/users cards as before | ✅ |
| 25 | SUB_USER doesn't see investment / net gain / net loss cards | ✅ (unchanged) |
| 26 | Legacy pages still work | ✅ |
| 27 | `docs/FRONTEND-README.md` present in repo | ✅ |

---

## 🎯 The 12-milestone delivery is complete

Across M1–M12 the frontend now covers every backend module from DR-1 through DR-8b:

| Backend module | Backend status | Frontend status |
|---|---|---|
| DR-1 Fishery foundation | ✅ | ✅ M6 |
| DR-2 Ingredients + Forecasts | ✅ | ✅ M2, M3 |
| DR-3 Formulations | ✅ | ✅ M4 |
| DR-4 Productions + Store | ✅ | ✅ M5 |
| DR-5 Consumption | ✅ | ✅ M8 |
| DR-6 Bulk uploads | ✅ | ✅ M11 |
| DR-7 Fishery deepening | ✅ | ✅ M9 |
| DR-8a Poultry foundation | ✅ | ✅ M7 |
| DR-8b Poultry metrics | ✅ | ✅ M10 |
| DR-8c Poultry health | ⏳ not built | ⏳ future (M13+) |

### What was **not** built (deliberately, flagged for future work)

1. **DR-8c Poultry Health** — the backend doesn't have `VaccinationRecord` or `PoultryTreatmentRecord` yet. When they land, add 2 tabs to `PoultryBatchDetail` using the exact pattern from M10's tabs.
2. **Backend endpoints the UI needs but doesn't have:**
    - `GET /feeding/formulations/templates` — would let CreateForecastDialog and CreateFormulationDialog offer a template picker instead of `formulaTemplateId: null`
    - `PUT /feeding/ingredients/{id}` — would let users edit ingredient cost/supplier
    - `DELETE /feeding/ingredients/{id}` — would let users soft-delete ingredients
    - `DELETE /feeding/formulations/{id}` (already exists on backend — frontend has it in M4 details page)
    - `feedBatchId` picker on Feedings — deferred in M8 since the store is fungible
3. **Dashboard further enrichment** — beyond the 3 KPI cards in M12, more operational metrics could be added once the backend exposes aggregation endpoints.
4. **`/config/features` endpoint** — would upgrade `FeatureFlagContext` from static to dynamic.

### The right next step

Pick up **DR-8c on the backend first**, then a **M13 frontend milestone** (2 tabs on `PoultryBatchDetail` + health summary cards). That's the natural closure of the 8-series.

Reply **"proceed with M13"** (or "start DR-8c") whenever you're ready for the next phase.