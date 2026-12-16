"""Draw the last year of GitHub activity using the standard library only."""

import json
import os
import time
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date, datetime, timezone
from html import escape
from pathlib import Path
from random import Random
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


def skyline(weeks):
    """One building per calendar week, one bright window per contribution."""
    rng = Random(4008)
    width = len(weeks) * 12
    water = 97
    parts = []
    put = parts.append

    def rect(x, y, w, h, colour):
        put(f'<path fill="#{colour}" d="M{x} {y}h{w}v{h}H{x}Z"/>')

    def marks(segments, colour):
        if segments:
            put(f'<path fill="#{colour}" d="{"".join(segments)}"/>')

    # The architecture is decorative. Only the lit windows encode activity.
    put('<g shape-rendering="crispEdges">')
    bands = [(0, "13122e"), (12, "1e1842"), (24, "292052"), (33, "36265e"),
             (41, "452d6b"), (48, "583573"), (54, "713f7f"), (60, "8a4885"),
             (64, "a55587"), (68, "c66788"), (71, "ed888a")]
    for i, (y, colour) in enumerate(bands):
        rect(0, y, width, (bands[i+1][0] if i+1 < len(bands) else water)-y, colour)

    for i, colour in enumerate(["626098", "9981b7", "edbed0", "ffdea4"]):
        stars = []
        for _ in range(66-19*i):
            x, y = rng.randrange(width), rng.randint(2, 40)
            stars.append(f"M{x} {y}h1v1h-1Z")
        marks(stars, colour)

    # A pixel crescent and thin banks of cloud.
    moon = width//6
    for y in range(-11, 12):
        r = round((121-y*y)**0.5)
        end = 6-round(max(0, 100-(y+5)**2)**0.5) if y < 5 else r
        if end >= -r:
            rect(moon-r, 29+y, min(r, end)+r+1, 1, "ffe6b7")
    for x, y, size, colour in [(0, 46, 82, "352459"), (55, 48, 70, "352459"),
                                (150, 40, 52, "2b2054"), (201, 55, 71, "54316b"),
                                (width-96, 45, 96, "37265d"), (width-175, 56, 98, "542f68")]:
        rect(x, y, size, 2, colour)
        for _ in range(15):
            left = rng.randint(x, x+size-10)
            rect(left, y-rng.randint(1, 5), rng.randint(6, 23), rng.randint(1, 4), colour)
    # A travelling meteor, with a still sky for reduced motion.
    put('<g class="meteor" opacity="0"><path fill="#f9c9b8" d="M196 18h3v1h-3zM199 17h3v1h-3zM202 16h3v1h-3z"/>'
        '<path fill="#ffe5c9" d="M193 18h3v2h-3z"/></g>')
    for i, colour in enumerate(("754171", "482d66")):
        x = -4
        while x < width:
            size = rng.randint(4, 15)
            y = rng.randint(57+i*8, 78)
            rect(x, y, size, water-y, colour)
            if rng.random() < .4:
                rect(x+2, y-3, 3, 4, colour)
            x += size+rng.randrange(4)

    # Denser grids let unusually busy weeks fit without truncating their counts.
    facade = ["221839", "2d204c", "1a1430", "1a1430", "251943"]
    glow = ["ffdf93", "ffac70", "fb937f", "ffe8b0", "f47e8a"]
    for i, count in enumerate(weeks):
        x = 12*i
        colour = rng.choice(facade)
        # Start with three windows per floor, scale only above 72 contributions.
        columns = max(3, (count+23)//24)
        rows = max(rng.randint(4, 9), (count+columns-1)//columns + 1)
        top = water-rows*3-3
        put(f'<g><title>Week {i+1} · {count} contribution{"s" if count != 1 else ""}</title>')
        rect(x, top, 12, water-top, colour)
        rect(x, top, 2, water-top, "15122e")
        rect(x, top, 12, 1, "9d5284")
        if i % 3:
            rect(x+2, top-3, 7, 3, colour)
            rect(x+2, top-3, 7, 1, "724575")
        if i % 4 == 2:
            rect(x+5, top-8, 1, 7, "211936")
        lit = set(rng.sample(range(rows * columns), count))
        windows = {c: [] for c in glow+["44305f"]}
        spacing = 9 / columns
        for slot in range(columns*rows):
            y, col = divmod(slot, columns)
            lamp = rng.choice(glow) if slot in lit else "44305f"
            left = x + 2 + col*spacing
            windows[lamp].append(f"M{left:g} {top+2+3*y}h{spacing*2/3:g}v2H{left:g}Z")
        for c, segments in windows.items():
            marks(segments, c)
        put("</g>")

    rect(0, water-1, width, 2, "0e1025")
    rect(0, water+1, width, 20, "15132e")
    for c in ["452a55", "543265", "241d42", "37204a"]:
        ripples = []
        for _ in range(112):
            x, y = rng.randrange(width), water+rng.randint(1, 18)
            ripples.append(f"M{x} {y}h{rng.randint(1, 14)}v1H{x}Z")
        marks(ripples, c)
    for c in ["9c5386", "da686f", "f79873"]:
        ripples = []
        for i, n in enumerate(weeks):
            for _ in range(min(8, round(n**.5))):
                x = i*12+rng.randint(1, 10)
                y = water + rng.randint(1, 6 if c == "f79873" else 13)
                ripples.append(f"M{x} {y}h{rng.randint(1, 7)}v1H{x}Z")
        marks(ripples, c)
    put("</g>")
    return width, "\n".join(parts)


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
    width, town = skyline(weeks)
    height = 117 * 2 + (154 if small else 90)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width*2} {height}" '
             f'width="{width*2}" height="{height}" role="img" aria-labelledby="title desc">',
             f'<title id="title">{detail} · {period}</title>',
             f'<desc id="desc">{records}. Each tower shows a week, oldest at left. Each lit window '
             'represents one contribution. Language percentages are by size in public, non-fork repositories.</desc>',
             '<style>@media (prefers-reduced-motion:no-preference){.meteor{animation:shoot 13s linear infinite}}'
             '@keyframes shoot{0%,6%,100%{opacity:0}1%{opacity:1}6%{transform:translate(-82px,28px)}}</style>',
             f'<rect width="100%" height="100%" fill="#15132e"/>',
             '<g transform="scale(2)">', town, '</g>']

    def label(x, y, value, size, colour, anchor):
        parts.append(f'<text x="{x}" y="{y}" font-family="Arial, Helvetica, sans-serif" '
                     f'font-size="{size}" fill="#{colour}" text-anchor="{anchor}" '
                     f'xml:space="preserve">{escape(value)}</text>')

    if small:
        label(width, 292, detail, 51, "fff0d7", "middle")
        label(width, 354, records, 46, "efc2d7", "middle")
    else:
        label(28, 268, detail, 25, "fff0d7", "start")
        label(width*2-28, 268, records, 25, "fff0d7", "end")
        label(28, 302, period, 20, "d9b2d4", "start")
        legend = "    ·    ".join(ratios)
        if len(legend) > 92:
            legend = "    ·    ".join(ratios[:3])
        label(width*2-28, 302, legend, 20, "d9b2d4", "end")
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

