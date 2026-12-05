import html
import json
import os
import re
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINKS_FILE = ROOT / "links.json"

DEFAULT_SOURCES = (
    "https://gamingroute.com/coin-master-free-spins-links/,"
    "https://dailyspinlinks.com/coin-master-free-links/"
)
SOURCES = [s.strip() for s in os.environ.get("MONITOR_SOURCES", DEFAULT_SOURCES).split(",") if s.strip()]

REWARD_RE = re.compile(r"https?://(?:rewards\.coinmaster\.com|static\.moonactive\.net)[^\"'<>\s]*")
DROP_PARAMS = {
    "af_ad",
    "af_adset",
    "af_dp",
    "af_channel",
    "af_siteid",
    "af_sub1",
    "af_sub2",
    "af_sub3",
    "af_sub4",
    "af_sub5",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
}
UA = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
}


def clean(raw):
    url = html.unescape(raw).rstrip(").,;!?")
    parts = urllib.parse.urlsplit(url)
    query = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query, keep_blank_values=True) if k not in DROP_PARAMS]
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, parts.path, urllib.parse.urlencode(query), ""))


def code_of(url):
    query = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
    return (query.get("c") or [""])[0]


def posted_date(code):
    match = re.search(r"_(\d{8})$", code)
    if not match:
        return None
    try:
        return datetime.strptime(match.group(1), "%Y%m%d").replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def fetch(url):
    request = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", "ignore")


def main():
    if LINKS_FILE.exists():
        data = json.loads(LINKS_FILE.read_text(encoding="utf-8"))
    else:
        data = {"links": []}
    links = data.get("links", [])
    known_urls = {clean(link.get("url", "")) for link in links}
    known_codes = {code_of(link.get("url", "")) for link in links if code_of(link.get("url", ""))}
    now = datetime.now(timezone.utc)
    added = 0

    for source in SOURCES:
        try:
            body = fetch(source)
        except Exception as error:
            print(f"fonte falhou: {source} ({error})")
            continue
        for raw in REWARD_RE.findall(body):
            url = clean(raw)
            code = code_of(url)
            if not code or url in known_urls or code in known_codes:
                continue
            posted = posted_date(code)
            expires = posted + timedelta(days=3) if posted else now + timedelta(days=3)
            if expires < now:
                continue
            known_urls.add(url)
            known_codes.add(code)
            links.append(
                {
                    "id": str(uuid.uuid4()),
                    "url": url,
                    "title": "Coin Master · prêmio",
                    "notes": "Adicionado automaticamente pelo monitor.",
                    "tag": "Prêmio",
                    "expiresAt": expires.date().isoformat(),
                    "status": "active",
                    "favorite": False,
                    "origin": "auto",
                    "addedAt": now.isoformat(),
                    "updatedAt": now.isoformat(),
                }
            )
            added += 1

    if added == 0:
        print(f"nenhum link novo, {len(links)} no total")
        return
    data["updatedAt"] = now.isoformat()
    data.setdefault("game", "Coin Master")
    data["links"] = links
    LINKS_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{added} links novos, {len(links)} no total")


if __name__ == "__main__":
    main()
