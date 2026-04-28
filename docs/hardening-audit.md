# Production Hardening Audit

**Date:** 2026-04-10
**Scope:** Transform from student project to institutional-grade financial analytics platform

---

## Phase 0: Audit Findings

### Data Layer
| Finding | Severity | Status |
|---------|----------|--------|
| All market data is mocked via SampleDataProvider | Critical | **Fixed** — Treasury provider with real sources |
| No source metadata or freshness tracking anywhere | Critical | **Fixed** — TreasuryDataEnvelope wraps all data |
| TreasuryYield type lacks timestamp, day-count, settlement | High | **Fixed** — New treasury types with full metadata |
| No data provenance or attribution | High | **Fixed** — DataSourceInfo on every response |

### Fixed Income Math
| Finding | Severity | Status |
|---------|----------|--------|
| Bootstrap uses linear DF interpolation (should be log-linear) | Medium | **Fixed** — Log-linear interpolation |
| Accrued interest calculation simplified (day-count not enforced) | Medium | Documented |
| No T-bill analytics (BDY, BEY, MMY) | High | **Fixed** — bill-analytics.ts |
| No relative value / mispricing detection | High | **Fixed** — relative-value.ts |

### Architecture
| Finding | Severity | Status |
|---------|----------|--------|
| No server-side data fetching | High | **Fixed** — API routes + server provider |
| No caching layer | Medium | **Fixed** — TreasuryCache with TTL |
| No release-aware status engine | High | **Fixed** — status-engine.ts |

---

## Changes Made

### New Files (Treasury Provider System)

```
src/lib/providers/treasury/
├── types.ts              — 30+ interfaces: TreasurySecurity, YieldCurveSnapshot, DataFeedStatus, etc.
├── provider.ts           — LiveTreasuryProvider: orchestrates all sources with fallback chain
├── status-engine.ts      — Release-aware feed state: LIVE/PRE_RELEASE/DELAYED/DEMO_FALLBACK
├── bill-analytics.ts     — Bank discount yield, bond equivalent yield, money market yield
├── relative-value.ts     — Mispricing engine: observed vs fitted curve, rich/cheap signals
├── cache.ts              — In-memory TTL cache with snapshot persistence
├── index.ts              — Barrel export
└── parsers/
    ├── fed-invest.ts     — FedInvest CSV parser for Treasury EOD prices
    └── fred.ts           — FRED API client + Treasury.gov CSV parser
```

### New API Routes

```
src/app/api/treasury/
├── yield-curve/route.ts  — GET /api/treasury/yield-curve(?date=YYYY-MM-DD)
├── securities/route.ts   — GET /api/treasury/securities
├── bills/route.ts        — GET /api/treasury/bills
└── status/route.ts       — GET /api/treasury/status
```

### New Frontend Hooks

```
src/lib/hooks/use-treasury-data.ts
  - useTreasuryYieldCurve(date?)
  - useTreasurySecurities()
  - useTreasuryBills()
  - useTreasuryStatus()
```

### New UI Components

```
src/components/ui/data-source-badge.tsx
  - DataSourceBadge (inline/tooltip/full variants)
  - FeedStatusCountdown
```

### New Tests (80 tests)

```
src/__tests__/treasury/
├── bill-analytics.test.ts   — 18 tests: BDY/BEY/MMY computation, round-trips, enrichment
├── status-engine.test.ts    — 18 tests: business day logic, feed state, countdown
├── parsers.test.ts          — 33 tests: FedInvest CSV, Treasury.gov CSV, interpolation, relative value
└── cache.test.ts            — 11 tests: TTL, eviction, export/import
```

### Modified Files

| File | Change |
|------|--------|
| `src/lib/finance/bootstrap.ts` | Upgraded interpolation from linear DF to log-linear (constant forward rate assumption) |

---

## Data Source Architecture

### Source Priority (Yield Curve)
1. **FRED API** — Requires free API key. Treasury Constant Maturity Rates (DGS series). Published ~4 PM ET.
2. **Treasury.gov CSV** — No auth required. Daily Treasury Yield Curve Rates. Published ~3:30 PM ET.
3. **Cached snapshot** — Previously fetched data from either source.
4. **Demo data** — Realistic sample curve. Clearly labeled as demonstration data.

### Source Priority (Security Prices)
1. **FedInvest CSV** — No auth required. EOD buy/sell/close prices for all outstanding Treasuries. Published ~6 PM ET.
2. **Cached snapshot**
3. **Empty array** (UI shows "no data" state)

### Data Envelope Pattern
Every response is wrapped in `TreasuryDataEnvelope<T>`:
```typescript
{
  data: T,                    // The actual payload
  source: DataSourceInfo,     // { id, name, url, attribution }
  status: DataFeedStatus,     // { state, fetchedAt, asOfDate, message, isCurrentDay, minutesToNextRelease }
  cacheKey: string            // For debugging
}
```

The UI can NEVER display data without knowing its provenance and freshness.

---

## Release-Aware Status Engine

The status engine understands Treasury data publishing schedules:

| State | Meaning |
|-------|---------|
| `LIVE` | Today's data has been released and fetched |
| `PRE_RELEASE` | Before today's publish window — showing yesterday's data (normal) |
| `DELAYED` | Past publish window but today's data hasn't arrived |
| `LAST_SNAPSHOT_ONLY` | Weekend/holiday — showing last business day (normal) |
| `DEMO_FALLBACK` | No live source available — using sample data |
| `ERROR` | Fetch failed |

Business day detection includes US federal holidays (2024-2026).

---

## Bill Analytics

Treasury Bill yields computed from first principles:

| Measure | Formula | Convention |
|---------|---------|------------|
| Bank Discount Yield | `d = [(F-P)/F] × (360/t)` | 360-day, face-value based |
| Bond Equivalent Yield | `BEY = [(F-P)/P] × (365/t)` (≤182d) | 365-day, price-based |
| Bond Equivalent Yield | Quadratic formula (>182d) | Coupon-equivalent method |
| Money Market Yield | `MMY = [(F-P)/P] × (360/t)` | 360-day, price-based |

Ordering invariant: BDY < MMY < BEY (always true for discount instruments).

---

## Relative Value Engine

Identifies rich/cheap securities by comparing observed yields against an interpolated fitted curve:

1. Reference curve: FRED Constant Maturity Rates (or Treasury.gov par yields)
2. Interpolation: Log-linear in discount factor space (equivalent to constant forward rate)
3. Spread = observed YTM − interpolated fitted yield, in basis points
4. Classification: rich (<-3 bps), fair (±3 bps), cheap (>+3 bps)
5. Results sorted by absolute spread (biggest mispricings first)

---

## Test Coverage

| Suite | Tests | What It Covers |
|-------|-------|---------------|
| Bill Analytics | 18 | BDY/BEY/MMY computation, round-trips, boundary cases, enrichment |
| Status Engine | 18 | Business day logic, holiday detection, feed state determination |
| Parsers | 33 | FedInvest CSV parsing, normalization, Treasury.gov CSV, curve slopes, interpolation, relative value |
| Cache | 11 | TTL behavior, eviction, snapshot export/import |
| **Total new** | **80** | |
| **Previous** | **227** | Finance math, bonds, bootstrap, forward rates, duration, risk, Monte Carlo, Black-Scholes |
| **Grand total** | **307** | |
