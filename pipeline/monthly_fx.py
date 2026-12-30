"""Bank Negara Malaysia / data.gov.my monthly MYR exchange rate CSV parser and fetcher."""

from __future__ import annotations

import csv
from dataclasses import dataclass
from datetime import datetime, timezone
import io
import re
import ssl
import urllib.request

import certifi

from pipeline.brent import parse_nullable_float

DEFAULT_MONTHLY_FX_CSV_URL = "https://storage.data.gov.my/finsector/exr/monthly.csv"

_ISO_YM_RE = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$")
_CURRENCY_CODE_RE = re.compile(r"^[A-Z]{3}$")
_REQUIRED_HEADERS = ("date", "indicator", "USD", "SGD", "EUR")


@dataclass(frozen=True)
class MonthlyFxObservation:
    series_id: str  # 3-letter currency code, e.g. "USD"
    period: str  # YYYY-MM
    value: float | None  # MYR per 1 unit of foreign currency
    unit: str
    frequency: str = "monthly"


@dataclass(frozen=True)
class MonthlyFxDataset:
    observations: list[MonthlyFxObservation]
    source_url: str
    source_updated_at: str | None
    retrieved_at: str


def to_year_month(raw: object) -> str | None:
    """Normalise an ISO date string ('2026-11-01' or '2026-11') to 'YYYY-MM' without timezone drift."""
    if not isinstance(raw, str):
        return None
    match = _ISO_YM_RE.match(raw.strip())
    if not match:
        return None
    return f"{match.group(1)}-{match.group(2)}"


def parse_monthly_fx_csv(
    csv_text: str,
    source_url: str = DEFAULT_MONTHLY_FX_CSV_URL,
    source_updated_at: str | None = None,
) -> MonthlyFxDataset:
    """Parse data.gov.my exr/monthly.csv (indicator == 'avg') into normalised long-format rows.

    Unpivots every 3-letter uppercase currency column into (series_id, period, value).
    Raises ValueError if required columns are missing or no valid rows are found.
    """
    retrieved_at = datetime.now(timezone.utc).isoformat()
    cleaned_text = csv_text.lstrip("\ufeff")
    reader = csv.DictReader(io.StringIO(cleaned_text))

    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = [col for col in _REQUIRED_HEADERS if col not in headers]
    if missing:
        raise ValueError(
            f"exr/monthly.csv schema mismatch: missing required column(s): {', '.join(missing)}"
        )

    currency_cols = [h for h in headers if _CURRENCY_CODE_RE.match(h)]
    observations: list[MonthlyFxObservation] = []

    for row in reader:
        indicator = (row.get("indicator") or "").strip().lower()
        if indicator != "avg":
            continue

        ym = to_year_month(row.get("date"))
        if ym is None:
            continue

        for code in currency_cols:
            observations.append(
                MonthlyFxObservation(
                    series_id=code,
                    period=ym,
                    value=parse_nullable_float(row.get(code)),
                    unit=f"MYR per {code}",
                    frequency="monthly",
                )
            )

    if not observations:
        raise ValueError("exr/monthly.csv parsed zero valid monthly 'avg' observations")

    observations.sort(key=lambda o: (o.period, o.series_id))
    return MonthlyFxDataset(
        observations=observations,
        source_url=source_url,
        source_updated_at=source_updated_at,
        retrieved_at=retrieved_at,
    )


def fetch_monthly_fx(
    url: str | None = None,
    timeout_s: int = 20,
) -> MonthlyFxDataset:
    """Download and parse exr/monthly.csv over HTTPS using certifi TLS verification."""
    target_url = (url or DEFAULT_MONTHLY_FX_CSV_URL).strip()
    req = urllib.request.Request(
        target_url,
        headers={"User-Agent": "hannweb-p1-pipeline/1.0"},
    )
    ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(req, timeout=timeout_s, context=ssl_ctx) as resp:
        raw_bytes = resp.read()
        last_modified = resp.headers.get("Last-Modified")

    csv_text = raw_bytes.decode("utf-8")
    return parse_monthly_fx_csv(
        csv_text,
        source_url=target_url,
        source_updated_at=last_modified,
    )


if __name__ == "__main__":
    ds = fetch_monthly_fx()
    non_null = [o for o in ds.observations if o.value is not None]
    currencies = sorted({o.series_id for o in ds.observations})
    latest_usd = [o for o in non_null if o.series_id == "USD"][-1]
    latest_sgd = [o for o in non_null if o.series_id == "SGD"][-1]
    print(f"Currencies:      {len(currencies)}")
    print(f"Total rows:      {len(ds.observations)} (non-null: {len(non_null)})")
    print(f"Period range:    {ds.observations[0].period} -> {ds.observations[-1].period}")
    print(f"Latest USD:      {latest_usd.period} = {latest_usd.value} ({latest_usd.unit})")
    print(f"Latest SGD:      {latest_sgd.period} = {latest_sgd.value} ({latest_sgd.unit})")
    print(f"Source updated:  {ds.source_updated_at}")
    print(f"App retrieved:   {ds.retrieved_at}")
