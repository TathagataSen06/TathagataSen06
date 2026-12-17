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


def render(summary, languages, small=False):
    """A pixel scoreboard and a shared linear scale for every week."""
    start, end, weeks, (total, active, streak, longest) = summary
    if not languages or any(n < 0 for n in languages.values()) or sum(languages.values()) <= 0:
        raise ValueError("Missing language data")
    if not weeks or sum(weeks) != total:
        raise ValueError("Incomplete activity chart")
    period = f"{start:%d %b %Y} – {end:%d %b %Y}"
    detail = f"{total:,} contributions on {active:,} days"
    stats = [(f"{total:,}", "CONTRIBUTIONS"), (str(active), "ACTIVE DAYS"),
             (str(streak), "DAY STREAK"), (str(longest), "DAY BEST")]
    w, h = (640, 438) if small else (1200, 293)
    ink, paper, red = "#16121a", "#fff0c6", "#da321e"
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*2}" height="{h*2}" '
             f'viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc">',
             f'<title id="title">{detail} · {period}</title>',
             f'<desc id="desc">{streak}-day streak, {longest}-day best. Each bar is a week, '
             'oldest at left. Language shares are by bytes in public, non-fork repositories.</desc>',
             f'<rect width="{w}" height="{h}" fill="{paper}"/>']
    add = parts.append

    def label(x, y, value, size, color, anchor="start", weight=700, italic=False):
        style = "italic" if italic else "normal"
        add(f'<text x="{x}" y="{y}" font-family="Arial,Helvetica,sans-serif" '
            f'font-size="{size}" font-style="{style}" font-weight="{weight}" '
            f'fill="{color}" text-anchor="{anchor}">{escape(value)}</text>')

    # One bit per column, top row first. Draw runs rather than relying on web fonts.
    digits = {
        "0": (14, 17, 19, 21, 25, 17, 14), "1": (4, 12, 20, 4, 4, 4, 31),
        "2": (14, 17, 1, 2, 4, 8, 31), "3": (30, 1, 1, 14, 1, 1, 30),
        "4": (2, 6, 10, 18, 31, 2, 2), "5": (31, 16, 16, 30, 1, 1, 30),
        "6": (14, 16, 16, 30, 17, 17, 14), "7": (31, 1, 2, 4, 8, 8, 8),
        "8": (14, 17, 17, 14, 17, 17, 14), "9": (14, 17, 17, 15, 1, 1, 14),
        ",": (0, 0, 0, 0, 0, 3, 3, 2),
    }

    def score(x, y, number, color):
        span = sum(3 if c == "," else 6 for c in number) - 1
        size = min(8, 264 // span)
        left = x - (size * span) // 2
        runs = []
        for char in number:
            width = 2 if char == "," else 5
            for row, mask in enumerate(digits[char]):
                bits = f"{mask:0{width}b}"
                start_col = 0
                while "1" in bits[start_col:]:
                    start_col = bits.index("1", start_col)
                    stop = (bits + "0").index("0", start_col)
                    length = size * (stop-start_col) + 1
                    runs.append(f"M{left+start_col*size} {y+(row-7)*size}h{length}v{size}h-{length}Z")
                    start_col = stop
            left += (width + 1)*size
        add(f'<path fill="{color}" d="{"".join(runs)}"/>')

    add(f'<rect width="{w}" height="49" fill="{ink}"/>')
    for j, tint in enumerate(("#ef3626", "#ff9542", "#ffc059")):
        add(f'<path fill="{tint}" d="M{21+j*14} 17h9v15h-9Z"/>')
    label(74, 34, "GITHUB", 27, paper)
    label(w-23, 33, period.upper(), 21 if small else 22, paper, "end", 600)
    for i, (number, unit) in enumerate(stats):
        x = (i % 2 * 320 + 160) if small else 150 + 300*i
        y = 123 + (i//2 * 111 if small else 0)
        score(x, y, number, red if i == 0 else ink)
        label(x, y+30, unit, 21 if small else 19, ink, "middle", 700)
        if (i % 2 == 0 if small else i < 3):
            edge = x + (160 if small else 150)
            add(f'<path d="M{edge} {y-54}v80" stroke="#e8b273" stroke-width="3" stroke-dasharray="4 5"/>')

    baseline = 367 if small else 242
    amplitude = 78 if small else 65
    step = (w-52) / len(weeks)
    peak = max(weeks) or 1
    for i, n in enumerate(weeks):
        x = round(22 + step*i, 2)
        height = round(n*amplitude/peak, 2)
        color = red if n == peak else ink
        add(f'<g><title>Week {i+1} · {n} contribution{"s" if n != 1 else ""}</title>')
        if n:
            add(f'<rect x="{x}" y="{baseline-height:.2f}" width="{step*.75:.2f}" '
                f'height="{height}" fill="{color}"/>')
            for offset in range(9, int(height), 9):
                add(f'<path d="M{x} {baseline-offset}h{step*.75:.2f}" stroke="{paper}" stroke-width="1"/>')
        else:
            add(f'<path d="M{x} {baseline}h{step*.75:.2f}" stroke="#bda98b" stroke-width="2"/>')
        add('</g>')
    add(f'<path d="M20 {baseline+5}H{w-22}" stroke="{ink}" stroke-width="1.7"/>')
    shares = [f"{k} {round(100*n/sum(languages.values()))}%" for k, n in languages.most_common()
              if k != "Other" and n > 0]
    if small:
        label(320, 414, "   ·   ".join(shares[:3]), 23, ink, "middle", 600)
    else:
        label(22, 277, "WEEKLY CONTRIBUTIONS", 18, ink, weight=700)
        legend = "   ·   ".join(shares[:4])
        label(w-22, 277, legend if len(legend) < 77 else "   ·   ".join(shares[:3]), 20, ink, "end", 600)
    add("</svg>\n")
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
