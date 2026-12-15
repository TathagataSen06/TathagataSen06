"""Draw the last year of GitHub activity using the standard library only."""

import json
import os
import time
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from html import escape
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

ASSETS = Path(__file__).resolve().parents[1] / "assets"
QUERY = """
query Profile($owner:String!, $after:String) {
  user(login:$owner) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first:50, after:$after, ownerAffiliations:[OWNER],
                 privacy:PUBLIC, isFork:false) {
      pageInfo { hasNextPage endCursor }
      nodes { languages(first:50,orderBy:{field:SIZE,direction:DESC}) {
        totalSize
        edges { size node { name } }
      } }
    }
  }
}
"""


def fetch():
    languages = Counter()
    cursor = None
    while True:
        data = {"query": QUERY, "variables": {"owner": "TathagataSen06", "after": cursor}}
        request = Request("https://api.github.com/graphql", json.dumps(data).encode(),
                          {"Authorization": "Bearer " + os.environ["GH_TOKEN"],
                           "Content-Type": "application/json", "User-Agent": "profile-activity"})
        for attempt in range(3):
            try:
                with urlopen(request, timeout=25) as response:
                    result = json.load(response)
                break
            except (URLError, TimeoutError, ValueError):
                if attempt == 2:
                    raise
                time.sleep(3 ** (attempt + 1))
        if result.get("errors"):
            raise ValueError("Incomplete GraphQL response. Keeping the previous profile.")
        user = result["data"]["user"]
        repos = user["repositories"]
        for repo in repos["nodes"]:
            stats = repo["languages"]
            remaining = stats["totalSize"]
            for edge in stats["edges"]:
                languages[edge["node"]["name"]] += edge["size"]
                remaining -= edge["size"]
            languages["Other"] += remaining
        if not repos["pageInfo"]["hasNextPage"]:
            break
        cursor = repos["pageInfo"]["endCursor"]
    return user["contributionsCollection"]["contributionCalendar"], languages


def summarize(calendar, today):
    days = [(date.fromisoformat(d["date"]), d["contributionCount"])
            for w in calendar["weeks"] for d in w["contributionDays"]]
    counts = [n for _, n in days]
    if (len(days) < 365 or len(days) > 373 or
            abs((today - days[-1][0]).days) > 1 or
            any(type(n) is not int or n < 0 for n in counts) or
            any((b[0] - a[0]).days != 1 for a, b in zip(days, days[1:])) or
            not sum(counts) or sum(counts) != calendar["totalContributions"]):
        raise ValueError("Missing or inconsistent calendar data. Keeping the previous profile.")
    best = run = 0
    for n in counts:
        run = run + 1 if n else 0
        best = max(best, run)
    # Leave the current day open until midnight, as on a daily streak counter.
    last = len(counts) - 1
    if not counts[last] and days[last][0] == today:
        last -= 1
    current = 0
    while last >= 0 and counts[last]:
        last -= 1
        current += 1
    weekly = [sum(w["contributionCount"] for w in week["contributionDays"])
              for week in calendar["weeks"]]
    return days[0][0], days[-1][0], weekly, (sum(counts), sum(n > 0 for n in counts), current, best)


def render(summary, languages, small=False):
    start, end, weeks, metrics = summary
    width, height, pad = (456, 395, 24) if small else (960, 314, 36)
    usable = width - 2 * pad
    navy, white, muted, lime = "#0c1526", "#f5f8ff", "#b5c7df", "#d9fa54"
    colors = [lime, "#639aff", "#bc9bfd", "#5de5d1", "#ff9d79", "#8595af"]
    labels = ["Contributions", "Active days", "Current streak", "Longest streak"]
    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    desc = ", ".join(f"{k} {v}" for k, v in zip(labels, metrics))
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-labelledby="title desc">',
             f'<title id="title">GitHub activity · {period}</title>',
             f'<desc id="desc">{desc}. Streaks count consecutive contribution days during this period. The chart shows weekly totals. Languages are by size across owned public repositories, excluding forks.</desc>',
             f'<rect width="{width}" height="{height}" rx="16" fill="{navy}"/>',
             '<g font-family="Arial, Helvetica, sans-serif">']

    def text(x, y, s, size=16, color=muted, weight=400, anchor="start"):
        parts.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}">{escape(str(s))}</text>')

    text(pad, 32 if small else 38, "Weekly activity", 16 if small else 18, white, 600)
    text(width-pad, 32 if small else 38, period, 14 if small else 16, muted, 400, "end")
    bottom = 95 if small else 115
    step = usable / len(weeks)
    scale = (45 if small else 56) / max(weeks)
    for i, count in enumerate(weeks):
        h = max(3, count * scale)
        x = pad + i * step
        fill = "#30415c" if not count else "#6196ff" if count < max(weeks) else lime
        parts.append(f'<rect x="{x:.1f}" y="{bottom-h:.1f}" width="{step*.77:.1f}" height="{h:.1f}" rx="2" fill="{fill}"><title>{count} contributions</title></rect>')

    for i, (name, n) in enumerate(zip(labels, metrics)):
        col = i % 2 if small else i
        x = pad + col * (usable // (2 if small else 4) + 6)
        y = bottom + (44 + 78*(i//2) if small else 56)
        value = f"{n:,}" + ((" day" if n == 1 else " days") if i >= 2 else "")
        text(x, y, value, 33 if small else 39, lime if i == 2 else white, 700)
        text(x, y+24, name, 16 if small else 18)

    if any(n < 0 for n in languages.values()) or sum(languages.values()) <= 0:
        raise ValueError("Invalid language sizes")
    top = Counter({k:v for k,v in languages.items() if k != "Other" and v}).most_common(4)
    total = sum(languages.values())
    rest = total - sum(n for _,n in top)
    if rest / total >= 0.005:
        top.append(("Other", rest))
    y = 280 if small else 236
    text(pad, y, "Public code by language", 15 if small else 16, muted)
    offset = pad
    for i, (lang, size) in enumerate(top):
        length = size / sum(n for _, n in top) * usable
        parts.append(f'<rect x="{offset:.2f}" y="{y+13}" width="{length:.2f}" height="6" fill="{colors[i]}"/>')
        offset += length
        x = pad + (i%3 * 138 if small else i*181)
        row = y + 49 + (i//3 * 29 if small else 0)
        label = (lang[:10]+"…") if len(lang)>11 else lang
        pct = round(100 * size / total)
        text(x, row, f"{label} {pct if pct else '<1'}%", 14 if small else 16, colors[i], 600)
    parts.append("</g>\n</svg>\n")
    svg = "\n".join(parts)
    ET.fromstring(svg)
    return svg


def main():
    calendar, languages = fetch()
    summary = summarize(calendar, datetime.now(timezone.utc).date())
    desktop = render(summary, languages)
    mobile = render(summary, languages, small=True)
    (ASSETS / "activity.svg").write_text(desktop, encoding="utf-8")
    (ASSETS / "activity-small.svg").write_text(mobile, encoding="utf-8")


if __name__ == "__main__":
    main()
