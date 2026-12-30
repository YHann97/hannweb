-- P1.6 · SQL Analytical Views for hannweb Market Data Pipeline (PostgreSQL 16+ / Neon)
-- Non-destructive views over raw `observations` — original records remain untouched.

-- 1. Approximate monthly MYR Brent benchmark:
--    Inner calendar-month join (YYYY-MM) of World Bank Brent (USD/bbl) × BNM monthly avg MYR/USD.
CREATE OR REPLACE VIEW v_brent_myr_monthly AS
SELECT
    b.period,
    b.value                                      AS brent_usd,
    f.value                                      AS myr_per_usd,
    ROUND((b.value * f.value)::numeric, 2)       AS brent_myr_approx,
    'MYR/bbl (approx.)'::text                    AS unit
FROM observations AS b
INNER JOIN observations AS f
    ON f.period = b.period
WHERE b.dataset_id = 'worldbank_brent'
  AND b.series_id  = 'brent_usd'
  AND b.value IS NOT NULL
  AND f.dataset_id = 'malaysia_monthly_fx'
  AND f.series_id  = 'USD'
  AND f.value IS NOT NULL
ORDER BY b.period;


-- 2. Malaysia Transport CPI Year-on-Year Inflation (% YoY):
--    Strict calendar join against the exact same month 1 year earlier (never row-offset).
CREATE OR REPLACE VIEW v_cpi_transport_yoy AS
SELECT
    cur.period,
    cur.series_id,
    cur.value                                                             AS index_current,
    prev.value                                                            AS index_prev_year,
    ROUND((100.0 * (cur.value / prev.value - 1.0))::numeric, 2)           AS yoy_pct,
    '% YoY'::text                                                         AS unit
FROM observations AS cur
INNER JOIN observations AS prev
    ON prev.dataset_id = cur.dataset_id
   AND prev.series_id  = cur.series_id
   AND prev.period     = TO_CHAR(
         (TO_DATE(cur.period || '-01', 'YYYY-MM-DD') - INTERVAL '1 year')::date,
         'YYYY-MM'
       )
WHERE cur.dataset_id = 'dosm_cpi_transport'
  AND cur.value IS NOT NULL
  AND prev.value IS NOT NULL
  AND prev.value > 0
ORDER BY cur.period;


-- 3. Day-weighted monthly retail fuel averages (RM/litre):
--    Carries each effective price forward across month boundaries until the next effective date,
--    splits intervals by calendar month (handling 28/29/30/31-day months & leap years),
--    and computes SUM(price * days_effective) / SUM(days_effective).
CREATE OR REPLACE VIEW v_fuel_monthly_day_weighted AS
WITH fuel_levels AS (
    SELECT
        series_id,
        region,
        scheme,
        TO_DATE(period, 'YYYY-MM-DD') AS effective_date,
        value
    FROM observations
    WHERE dataset_id = 'malaysia_fuelprice'
      AND value IS NOT NULL
),
spans AS (
    SELECT
        series_id,
        region,
        scheme,
        effective_date,
        COALESCE(
            LEAD(effective_date) OVER (PARTITION BY series_id ORDER BY effective_date),
            (DATE_TRUNC('month', effective_date) + INTERVAL '1 month')::date
        ) AS next_effective_date,
        value
    FROM fuel_levels
),
monthly_slices AS (
    SELECT
        s.series_id,
        s.region,
        s.scheme,
        gs.month_start::date AS month_start,
        s.value,
        (
            LEAST(s.next_effective_date, (gs.month_start + INTERVAL '1 month')::date)
            - GREATEST(s.effective_date, gs.month_start::date)
        ) AS days_effective
    FROM spans AS s
    CROSS JOIN LATERAL generate_series(
        DATE_TRUNC('month', s.effective_date)::date,
        DATE_TRUNC('month', (s.next_effective_date - INTERVAL '1 day'))::date,
        INTERVAL '1 month'
    ) AS gs(month_start)
    WHERE s.next_effective_date > s.effective_date
)
SELECT
    series_id,
    MAX(region)                                                                  AS region,
    MAX(scheme)                                                                  AS scheme,
    TO_CHAR(month_start, 'YYYY-MM')                                              AS period,
    ROUND((SUM(value * days_effective) / SUM(days_effective))::numeric, 3)       AS weighted_avg_rm_per_l,
    SUM(days_effective)::integer                                                 AS covered_days,
    'RM/litre (day-weighted)'::text                                              AS unit
FROM monthly_slices
WHERE days_effective > 0
GROUP BY series_id, month_start
ORDER BY series_id, period;
