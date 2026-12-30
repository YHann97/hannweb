"""World Bank Commodity Markets (Pink Sheet) Brent crude oil parser and fetcher."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from io import BytesIO
import math
import os
import re
import ssl
import urllib.request

import certifi
import openpyxl

DEFAULT_WB_XLSX_URL = (
    "https://thedocs.worldbank.org/en/doc/"
    "74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/"
    "CMO-Historical-Data-Monthly.xlsx"
)

# Matches World Bank monthly period codes like "1960M01" or "2026M11".
# Month must be 01..12; anything else (e.g. "2026M13" or header text) is rejected.
_WB_MONTH_RE = re.compile(r"^(\d{4})M(0[1-9]|1[0-2])$")

# Known missing-value markers used in World Bank Pink Sheet spreadsheets.
_MISSING_MARKERS = {"", "…", "...", "-", "na", "n/a"}


@dataclass(frozen=True)
class BrentObservation:
    series_id: str
    period: str  # YYYY-MM
    value: float | None
    unit: str
    frequency: str = "monthly"


@dataclass(frozen=True)
class BrentDataset:
    observations: list[BrentObservation]
    source_url: str
    source_updated_at: str | None
    retrieved_at: str


def parse_worldbank_period(raw: object) -> str | None:
    """Convert a World Bank monthly code (e.g. '2026M11') to 'YYYY-MM' ('2026-11').

    Returns None for non-strings, header rows, or invalid month numbers.
    """
    if not isinstance(raw, str):
        return None
    match = _WB_MONTH_RE.match(raw.strip())
    if not match:
        return None
    year, month = match.group(1), match.group(2)
    return f"{year}-{month}"


def parse_nullable_float(raw: object) -> float | None:
    """Parse a spreadsheet cell into a finite float, or None if missing/invalid.

    Important edge cases:
    - Booleans are rejected (in Python, isinstance(True, int) is True!).
    - Zero (0 or '0') is a valid number and returns 0.0, NOT None.
    - Non-finite values (NaN, +inf, -inf) return None.
    """
    if raw is None or isinstance(raw, bool):
        return None

    if isinstance(raw, (int, float)):
        val = float(raw)
        return val if math.isfinite(val) else None

    if isinstance(raw, str):
        cleaned = raw.strip()
        if cleaned.lower() in _MISSING_MARKERS:
            return None
        try:
            val = float(cleaned)
        except ValueError:
            return None
        return val if math.isfinite(val) else None

    return None


def _cell_text(val: object) -> str:
    if val is None:
        return ""
    return str(val).strip()


def parse_brent_workbook(
    xlsx_bytes: bytes,
    source_url: str = DEFAULT_WB_XLSX_URL,
) -> BrentDataset:
    """Parse monthly Brent crude observations from World Bank Pink Sheet .xlsx bytes.

    Dynamically locates the 'Monthly Prices' sheet, 'Crude oil, Brent' column,
    and '($/bbl)' unit row. Raises ValueError if the expected schema changes.
    """
    retrieved_at = datetime.now(timezone.utc).isoformat()
    wb = openpyxl.load_workbook(BytesIO(xlsx_bytes), data_only=True, read_only=True)
    try:
        target_name = next(
            (name for name in wb.sheetnames if re.match(r"^monthly\s*prices$", name.strip(), re.I)),
            None,
        )
        if target_name is None:
            raise ValueError(
                f"Workbook missing 'Monthly Prices' sheet (found: {', '.join(wb.sheetnames)})"
            )

        sheet = wb[target_name]
        rows = list(sheet.iter_rows(values_only=True))
    finally:
        wb.close()

    source_updated_at: str | None = None
    header_row_idx: int | None = None
    brent_col_idx: int | None = None

    for r_idx, row in enumerate(rows[:15]):
        if not row:
            continue
        first_cell = _cell_text(row[0])
        if source_updated_at is None and re.match(r"^updated on\s+", first_cell, re.I):
            source_updated_at = re.sub(r"^updated on\s+", "", first_cell, flags=re.I).strip()

        for c_idx, cell in enumerate(row):
            if re.match(r"^crude oil,\s*brent$", _cell_text(cell), re.I):
                header_row_idx = r_idx
                brent_col_idx = c_idx
                break
        if header_row_idx is not None:
            break

    if header_row_idx is None or brent_col_idx is None:
        raise ValueError("Workbook schema mismatch: could not locate 'Crude oil, Brent' column")

    if header_row_idx + 1 >= len(rows):
        raise ValueError("Workbook schema mismatch: missing unit row below header")

    unit_row = rows[header_row_idx + 1]
    unit_text = _cell_text(unit_row[brent_col_idx]) if brent_col_idx < len(unit_row) else ""
    if not re.search(r"\$/bbl", unit_text, re.I):
        raise ValueError(f"Unexpected Brent unit '{unit_text}' (expected $/bbl)")

    observations: list[BrentObservation] = []
    for row in rows[header_row_idx + 2 :]:
        if not row:
            continue
        period = parse_worldbank_period(row[0])
        if period is None:
            continue
        raw_val = row[brent_col_idx] if brent_col_idx < len(row) else None
        observations.append(
            BrentObservation(
                series_id="brent_usd",
                period=period,
                value=parse_nullable_float(raw_val),
                unit="USD/bbl",
                frequency="monthly",
            )
        )

    if not observations:
        raise ValueError("Parsed zero valid monthly Brent observations")

    observations.sort(key=lambda o: o.period)
    return BrentDataset(
        observations=observations,
        source_url=source_url,
        source_updated_at=source_updated_at,
        retrieved_at=retrieved_at,
    )


def fetch_brent_observations(
    url: str | None = None,
    timeout_s: int = 20,
) -> BrentDataset:
    """Download and parse the World Bank monthly Brent workbook over HTTPS."""
    target_url = (url or os.environ.get("WORLD_BANK_MONTHLY_XLSX_URL") or DEFAULT_WB_XLSX_URL).strip()
    req = urllib.request.Request(
        target_url,
        headers={"User-Agent": "hannweb-p1-pipeline/1.0"},
    )
    ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(req, timeout=timeout_s, context=ssl_ctx) as resp:
        xlsx_bytes = resp.read()
    return parse_brent_workbook(xlsx_bytes, source_url=target_url)


if __name__ == "__main__":
    ds = fetch_brent_observations()
    non_null = [o for o in ds.observations if o.value is not None]
    latest = non_null[-1] if non_null else None
    print(f"Total rows:      {len(ds.observations)} (non-null: {len(non_null)})")
    print(f"Period range:    {ds.observations[0].period} -> {ds.observations[-1].period}")
    print(f"Latest value:    {latest.period} = {latest.value} {latest.unit}" if latest else "Latest: None")
    print(f"Source updated:  {ds.source_updated_at}")
    print(f"App retrieved:   {ds.retrieved_at}")
