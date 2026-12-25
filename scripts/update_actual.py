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

DAILY_NUM = [
    "sleep_h", "sleep_score", "deep_min", "light_min", "rem_min", "awake_min",
    "hrv_avg", "resting_hr", "bb_high", "bb_low", "bb_wake", "stress_avg", "steps",
    "sleep_need_h", "hrv_weekly_avg", "hrv_base_low", "hrv_base_high",
    "readiness", "recovery_h", "acute_load", "chronic_load", "load_ratio",
    "vo2max_run", "vo2max_bike",
]
DAILY_TXT = ["hrv_status", "bed_time", "wake_time", "readiness_level", "training_status"]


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


def opt(v, nd=2):
    s = str(v if v is not None else "").strip().replace(",", ".")
    if s == "":
        return None
    try:
        x = float(s)
    except ValueError:
        return None
    return int(x) if x == int(x) and nd == 0 else round(x, nd)


def hhmm(v):
    m = re.match(r"\s*(\d{1,2}):(\d{2})", str(v or ""))
    return "%02d:%s" % (int(m.group(1)), m.group(2)) if m else None


def build_daily(min_date):
    out = {}
    try:
        rows = fetch_rows("Daily")
    except Exception:
        return out
    for row in rows:
        m = re.match(r"\d{4}-\d{2}-\d{2}", (row.get("date") or "").strip())
        if not m:
            continue
        ds = m.group(0)
        if datetime.strptime(ds, "%Y-%m-%d").date() < min_date:
            continue
        item = {k: opt(row.get(k)) for k in DAILY_NUM}
        for k in DAILY_TXT:
            v = (row.get(k) or "").strip()
            item[k] = hhmm(v) if k in ("bed_time", "wake_time") else (v or None)
        out[ds] = item
    return dict(sorted(out.items()))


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
        typ = (row.get("type") or "").strip()
        group = GROUPS.get(typ, "other")
        minutes = round(num(row.get("minutes")))
        km = round(num(row.get("km")), 2)
        zones = [opt(row.get("z%d_min" % i), 1) for i in range(1, 6)]
        item = {
            "type": group,
            "kind": typ,
            "title": (row.get("name") or "").strip(),
            "time": (row.get("time") or "").strip()[:5],
            "minutes": minutes,
            "km": km,
            "avg_hr": round(num(row.get("avg_hr"))),
            "max_hr": opt(row.get("max_hr"), 0),
            "calories": opt(row.get("calories"), 0),
            "avg_power": opt(row.get("avg_power"), 0),
            "norm_power": opt(row.get("norm_power"), 0),
            "aerobic_te": opt(row.get("aerobic_te"), 1),
            "anaerobic_te": opt(row.get("anaerobic_te"), 1),
            "load": opt(row.get("load"), 0),
            "pace_s": opt(row.get("pace_s"), 0),
            "cadence": opt(row.get("cadence"), 0),
            "swolf": opt(row.get("swolf"), 0),
            "elev": opt(row.get("elev_gain_m"), 0),
            "zones": None if all(z is None for z in zones) else [z or 0 for z in zones],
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
        "daily": build_daily(min_date),
    }
    with open("actual.js", "w", encoding="utf-8") as f:
        f.write("window.ACTUAL = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")


if __name__ == "__main__":
    main()
