"""Draw the last year of GitHub activity using the standard library only."""

import json
import os
import time
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date, datetime, timezone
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


def constellation(weeks):
    """Altitude is proportional to the square root of contributions per week."""
    width = 748 / (len(weeks) - 1)
    amplitude = 92 / max(1, max(weeks))**.5
    coords = [(round(170 + i * width, 2), round(120 - amplitude * n**.5, 2))
              for i, n in enumerate(weeks)]
    path = 'M' + 'L'.join(f'{x} {y}' for x, y in coords)
    parts = [f'<path d="{path}" fill="none" stroke="#fddb8d" stroke-width="2.2"/>']
    for i, ((x, y), n) in enumerate(zip(coords, weeks), 1):
        parts.append(f'<g transform="translate({x} {y})"><title>Week {i} · {n} '
                     f'contribution{"s" if n != 1 else ""}</title>')
        if n:
            parts.append('<circle r="5.5" fill="#ffb743" stroke="#623e38" stroke-width="1.6"/>'
                         '<path d="M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z" fill="#fff9cb"/>')
        else:
            parts.append('<circle r="3.1" stroke="#a3d9ff" stroke-width="1.8" fill="#172b58"/>')
        parts.append('</g>')
    return ''.join(parts)


def render(summary, languages, small=False):
    start, end, weeks, (total, active, streak, longest) = summary
    if any(v < 0 for v in languages.values()) or sum(languages.values()) <= 0:
        raise ValueError("Missing language data")
    ordered = Counter({k:v for k,v in languages.items() if k!="Other" and v}).most_common(4)
    rest = sum(languages.values()) - sum(n for _, n in ordered)
    if rest:
        ordered.append(("Other", rest))
    ratios = []
    for name, size in ordered:
        percent = round(100*size/sum(languages.values()))
        ratios.append(f"{name} {percent or '<1'}%")
    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    detail = f"{total:,} contributions on {active:,} days"
    records = f"{streak}-day streak   /   {longest}-day best"
    height = 493 if small else 395
    night = (ASSETS / "sea" / "night.svg").read_text(encoding="utf-8")
    ET.fromstring(night)
    drawing = night.split('</title>', 1)[1].rsplit('</svg>', 1)[0]
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
             f'viewBox="0 0 1200 {height}" width="2400" height="{height*2}" role="img" '
             'aria-labelledby="title desc" stroke-linecap="round" stroke-linejoin="round">',
             f'<title id="title">{detail} · {period}</title>',
             f'<desc id="desc">{records}. Each point marks one week, oldest at left. '
             'The higher a star, the busier the week. Hollow circles are inactive weeks. '
             'Language percentages are by size in public, non-fork repositories.</desc>',
             '<rect width="100%" height="100%" fill="#081c31"/>', drawing, constellation(weeks)]

    def label(x, y, value, size, colour, anchor):
        parts.append(f'<text x="{x}" y="{y}" font-family="Arial, Helvetica, sans-serif" '
                     f'font-size="{size}" fill="#{colour}" text-anchor="{anchor}" '
                     f'xml:space="preserve">{escape(value)}</text>')

    if small:
        label(600, 362, detail, 58, "fff2c3", "middle")
        label(600, 441, records, 51, "a5e6ee", "middle")
    else:
        label(32, 325, detail, 27, "fff2c3", "start")
        label(1168, 325, records, 27, "fff2c3", "end")
        label(32, 367, period, 22, "a5e6ee", "start")
        legend = "   ·   ".join(ratios)
        if len(legend) > 83:
            legend = "   ·   ".join(ratios[:3])
        label(1168, 367, legend, 21, "a5e6ee", "end")
    parts.append('</svg>\n')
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

