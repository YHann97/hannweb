"""Ministry of Finance / data.gov.my Malaysian retail fuel prices CSV parser and fetcher."""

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

DEFAULT_FUEL_CSV_URL = "https://storage.data.gov.my/commodities/fuelprice.csv"

_ISO_DATE_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")
_REQUIRED_HEADERS = ("series_type", "date", "ron95", "ron97", "diesel")

FUEL_SERIES_META: dict[str, tuple[str, str]] = {
    # series_id -> (region, scheme)
    "ron95": ("Malaysia", "Published retail reference"),
    "ron95_budi95": ("Malaysia", "BUDI95 eligible"),
    "ron95_skps": ("Malaysia", "SKPS eligible"),
    "ron97": ("Malaysia", "Market float"),
    "diesel": ("Peninsular Malaysia", "Published retail reference"),
    "diesel_eastmsia": ("Sabah, Sarawak & Labuan", "East Malaysia retail"),
    "diesel_skds": ("Peninsular Malaysia", "SKDS eligible"),
    "diesel_budi": ("Peninsular Malaysia", "BUDI eligible"),
}


@dataclass(frozen=True)
class FuelObservation:
    series_id: str  # e.g. "ron95", "ron95_budi95", "diesel_skds"
    period: str  # YYYY-MM-DD effective date
    value: float | None  # RM/litre (None before a scheme existed)
    unit: str = "RM/litre"
    frequency: str = "weekly"
    region: str | None = None
    scheme: str | None = None


@dataclass(frozen=True)
class FuelDataset:
    observations: list[FuelObservation]
    source_url: str
    source_updated_at: str | None
    retrieved_at: str


def parse_fuel_csv(
    csv_text: str,
    source_url: str = DEFAULT_FUEL_CSV_URL,
    source_updated_at: str | None = None,
) -> FuelDataset:
    """Parse fuelprice.csv (series_type == 'level' only) into normalised long-format rows.

    Preserves effective dates, regions, and policy schemes separately, and keeps
    unavailable or pre-introduction cells as None (never backfilling).
    """
    retrieved_at = datetime.now(timezone.utc).isoformat()
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))

    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = [col for col in _REQUIRED_HEADERS if col not in headers]
    if missing:
        raise ValueError(
            f"fuelprice.csv schema mismatch: missing required column(s): {', '.join(missing)}"
        )

    series_cols = [h for h in headers if h not in ("series_type", "date")]
    observations: list[FuelObservation] = []

    for row in reader:
        series_type = (row.get("series_type") or "").strip().lower()
        if series_type != "level":
            continue

        date_str = (row.get("date") or "").strip()
        if not _ISO_DATE_RE.match(date_str):
            continue

        for col in series_cols:
            region, scheme = FUEL_SERIES_META.get(col, (None, None))
            observations.append(
                FuelObservation(
                    series_id=col,
                    period=date_str,
                    value=parse_nullable_float(row.get(col)),
                    unit="RM/litre",
                    frequency="weekly",
                    region=region,
                    scheme=scheme,
                )
            )

    if not observations:
        raise ValueError("fuelprice.csv parsed zero valid 'level' observations")

    observations.sort(key=lambda o: (o.period, o.series_id))
    return FuelDataset(
        observations=observations,
        source_url=source_url,
        source_updated_at=source_updated_at,
        retrieved_at=retrieved_at,
    )


def fetch_fuel_prices(
    url: str | None = None,
    timeout_s: int = 20,
) -> FuelDataset:
    """Download and parse fuelprice.csv over HTTPS using certifi TLS verification."""
    target_url = (url or DEFAULT_FUEL_CSV_URL).strip()
    req = urllib.request.Request(
        target_url,
        headers={"User-Agent": "hannweb-p1-pipeline/1.0"},
    )
    ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(req, timeout=timeout_s, context=ssl_ctx) as resp:
        raw_bytes = resp.read()
        last_modified = resp.headers.get("Last-Modified")

    return parse_fuel_csv(
        raw_bytes.decode("utf-8"),
        source_url=target_url,
        source_updated_at=last_modified,
    )


if __name__ == "__main__":
    ds = fetch_fuel_prices()
    non_null = [o for o in ds.observations if o.value is not None]
    series = sorted({o.series_id for o in ds.observations})
    latest_date = non_null[-1].period
    latest_rows = {o.series_id: o.value for o in non_null if o.period == latest_date}
    print(f"Series ({len(series)}):     {', '.join(series)}")
    print(f"Total rows:      {len(ds.observations)} (non-null: {len(non_null)})")
    print(f"Date range:      {ds.observations[0].period} -> {latest_date}")
    print(f"Latest ({latest_date}): {latest_rows}")
    print(f"Source updated:  {ds.source_updated_at}")
    print(f"App retrieved:   {ds.retrieved_at}")
