import csv
import io
import json
import os
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

SHEET_ID = os.environ.get("SHEET_ID") or "1dSBrbiM1FichQMMIQ_R8k_Z2aRNYht6fzr5UdE11shM"
KEEP_DAYS = 60

GROUPS = {
    "lap_swimming": "swim",
    "open_water_swimming": "swim",
    "swimming": "swim",
    "cycling": "bike",
    "indoor_cycling": "bike",
    "virtual_ride": "bike",
    "road_biking": "bike",
    "running": "run",
    "treadmill_running": "run",
    "trail_running": "run",
    "hiit": "strength",
    "strength_training": "strength",
}


def fetch_rows(sheet):
    url = (
        "https://docs.google.com/spreadsheets/d/%s/gviz/tq?tqx=out:csv&sheet=%s"
        % (SHEET_ID, urllib.parse.quote(sheet))
    )
    with urllib.request.urlopen(url, timeout=60) as r:
        text = r.read().decode("utf-8")
    return list(csv.DictReader(io.StringIO(text)))


def sync_time():
    try:
        rows = fetch_rows("Meta")
    except Exception:
        return ""
    for r in rows:
        v = (r.get("synced_at") or "").strip()
        if re.match(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}", v):
            return v[:16]
    return ""


def num(v):
    try:
        return float(str(v).replace(",", "."))
    except ValueError:
        return 0.0


def main():
    now = datetime.now(ZoneInfo("Europe/Kyiv"))
    min_date = (now - timedelta(days=KEEP_DAYS)).date()
    days = {}
    weeks = {}
    for row in fetch_rows("Activities"):
        m = re.match(r"\d{4}-\d{2}-\d{2}", (row.get("date") or "").strip())
        if not m:
            continue
        ds = m.group(0)
        d = datetime.strptime(ds, "%Y-%m-%d").date()
        if d < min_date:
            continue
        group = GROUPS.get((row.get("type") or "").strip(), "other")
        minutes = round(num(row.get("minutes")))
        km = round(num(row.get("km")), 2)
        item = {
            "type": group,
            "title": (row.get("name") or "").strip(),
            "minutes": minutes,
            "km": km,
            "avg_hr": round(num(row.get("avg_hr"))),
        }
        days.setdefault(ds, []).append(item)
        monday = (d - timedelta(days=d.weekday())).isoformat()
        w = weeks.setdefault(
            monday,
            {"sessions": 0, "swim": 0, "bike": 0, "run": 0, "strength": 0, "other": 0},
        )
        w["sessions"] += 1
        w[group] += minutes

    out = {
        "generated": sync_time(),
        "days": dict(sorted(days.items())),
        "weeks": dict(sorted(weeks.items())),
    }
    with open("actual.js", "w", encoding="utf-8") as f:
        f.write("window.ACTUAL = " + json.dumps(out, ensure_ascii=False, indent=2) + ";\n")


if __name__ == "__main__":
    main()
