"""OpenDOSM Transport CPI (MCOICOP 07) and Crude Oil IPI (MSIC 061) CSV parsers and fetchers."""

from __future__ import annotations

import csv
from dataclasses import dataclass
from datetime import datetime, timezone
import io
import ssl
import urllib.request

import certifi

from pipeline.brent import parse_nullable_float
from pipeline.monthly_fx import to_year_month

DEFAULT_MCOICOP_CSV_URL = "https://storage.dosm.gov.my/dictionaries/mcoicop.csv"
DEFAULT_CPI_2D_CSV_URL = "https://storage.dosm.gov.my/cpi/cpi_2d.csv"
DEFAULT_IPI_3D_CSV_URL = "https://storage.dosm.gov.my/ipi/ipi_3d.csv"


@dataclass(frozen=True)
class DosmObservation:
    series_id: str  # e.g. "cpi_07" or "ipi_061_abs"
    period: str  # YYYY-MM
    value: float | None
    unit: str
    frequency: str = "monthly"


@dataclass(frozen=True)
class DosmDataset:
    observations: list[DosmObservation]
    source_url: str
    source_updated_at: str | None
    retrieved_at: str


def _fetch_text(url: str, timeout_s: int = 20) -> tuple[str, str | None]:
    req = urllib.request.Request(
        url.strip(),
        headers={"User-Agent": "hannweb-p1-pipeline/1.0"},
    )
    ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(req, timeout=timeout_s, context=ssl_ctx) as resp:
        raw_bytes = resp.read()
        last_modified = resp.headers.get("Last-Modified")
    return raw_bytes.decode("utf-8"), last_modified


def resolve_transport_division_code(mcoicop_csv_text: str) -> str:
    """Resolve the 2-digit MCOICOP division code for 'Transport' (preserving leading zeros, e.g. '07')."""
    reader = csv.DictReader(io.StringIO(mcoicop_csv_text.lstrip("\ufeff")))
    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = [col for col in ("digits", "division", "desc_en") if col not in headers]
    if missing:
        raise ValueError(
            f"mcoicop.csv schema mismatch: missing required column(s): {', '.join(missing)}"
        )

    for row in reader:
        digits = (row.get("digits") or "").strip()
        desc_en = (row.get("desc_en") or "").strip()
        division = (row.get("division") or "").strip()
        if digits == "2" and desc_en.lower() == "transport" and division:
            return division

    raise ValueError("Could not resolve 2-digit 'Transport' division code from mcoicop.csv")


def parse_transport_cpi_csv(
    cpi_csv_text: str,
    division_code: str,
    source_url: str = DEFAULT_CPI_2D_CSV_URL,
    source_updated_at: str | None = None,
) -> DosmDataset:
    """Parse OpenDOSM cpi_2d.csv for an exact string division code (e.g. '07')."""
    retrieved_at = datetime.now(timezone.utc).isoformat()
    reader = csv.DictReader(io.StringIO(cpi_csv_text.lstrip("\ufeff")))
    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = [col for col in ("date", "division", "index") if col not in headers]
    if missing:
        raise ValueError(
            f"cpi_2d.csv schema mismatch: missing required column(s): {', '.join(missing)}"
        )

    observations: list[DosmObservation] = []
    for row in reader:
        if (row.get("division") or "").strip() != division_code:
            continue
        ym = to_year_month(row.get("date"))
        if ym is None:
            continue
        observations.append(
            DosmObservation(
                series_id=f"cpi_{division_code}",
                period=ym,
                value=parse_nullable_float(row.get("index")),
                unit="Index (2010=100)",
                frequency="monthly",
            )
        )

    if not observations:
        raise ValueError(f"No CPI observations found for division code '{division_code}'")

    observations.sort(key=lambda o: o.period)
    return DosmDataset(
        observations=observations,
        source_url=source_url,
        source_updated_at=source_updated_at,
        retrieved_at=retrieved_at,
    )


def parse_crude_oil_ipi_csv(
    ipi_csv_text: str,
    group_code: str = "061",
    source_url: str = DEFAULT_IPI_3D_CSV_URL,
    source_updated_at: str | None = None,
) -> DosmDataset:
    """Parse OpenDOSM ipi_3d.csv for series == 'abs' and exact string MSIC group (default '061')."""
    retrieved_at = datetime.now(timezone.utc).isoformat()
    reader = csv.DictReader(io.StringIO(ipi_csv_text.lstrip("\ufeff")))
    headers = [h.strip() for h in (reader.fieldnames or [])]
    missing = [col for col in ("series", "date", "group", "index") if col not in headers]
    if missing:
        raise ValueError(
            f"ipi_3d.csv schema mismatch: missing required column(s): {', '.join(missing)}"
        )

    observations: list[DosmObservation] = []
    for row in reader:
        if (row.get("series") or "").strip() != "abs":
            continue
        if (row.get("group") or "").strip() != group_code:
            continue
        ym = to_year_month(row.get("date"))
        if ym is None:
            continue
        observations.append(
            DosmObservation(
                series_id=f"ipi_{group_code}_abs",
                period=ym,
                value=parse_nullable_float(row.get("index")),
                unit="Output index (not seasonally adjusted)",
                frequency="monthly",
            )
        )

    if not observations:
        raise ValueError(f"No IPI observations found for series='abs' and group='{group_code}'")

    observations.sort(key=lambda o: o.period)
    return DosmDataset(
        observations=observations,
        source_url=source_url,
        source_updated_at=source_updated_at,
        retrieved_at=retrieved_at,
    )


def fetch_transport_cpi(
    mcoicop_url: str = DEFAULT_MCOICOP_CSV_URL,
    cpi_url: str = DEFAULT_CPI_2D_CSV_URL,
    timeout_s: int = 20,
) -> DosmDataset:
    mcoicop_text, _ = _fetch_text(mcoicop_url, timeout_s=timeout_s)
    division_code = resolve_transport_division_code(mcoicop_text)
    cpi_text, last_modified = _fetch_text(cpi_url, timeout_s=timeout_s)
    return parse_transport_cpi_csv(
        cpi_text,
        division_code=division_code,
        source_url=cpi_url,
        source_updated_at=last_modified,
    )


def fetch_crude_oil_ipi(
    ipi_url: str = DEFAULT_IPI_3D_CSV_URL,
    timeout_s: int = 20,
) -> DosmDataset:
    ipi_text, last_modified = _fetch_text(ipi_url, timeout_s=timeout_s)
    return parse_crude_oil_ipi_csv(
        ipi_text,
        group_code="061",
        source_url=ipi_url,
        source_updated_at=last_modified,
    )


if __name__ == "__main__":
    cpi = fetch_transport_cpi()
    ipi = fetch_crude_oil_ipi()
    print(
        f"CPI ({cpi.observations[0].series_id}): "
        f"{len(cpi.observations)} rows | {cpi.observations[0].period} -> {cpi.observations[-1].period} | "
        f"latest={cpi.observations[-1].value} ({cpi.observations[-1].unit}) | updated={cpi.source_updated_at}"
    )
    print(
        f"IPI ({ipi.observations[0].series_id}): "
        f"{len(ipi.observations)} rows | {ipi.observations[0].period} -> {ipi.observations[-1].period} | "
        f"latest={ipi.observations[-1].value} ({ipi.observations[-1].unit}) | updated={ipi.source_updated_at}"
    )
