#!/usr/bin/env python3
"""saengche-ops 일일 점검 (표준 라이브러리만 사용).

1. ops_data.json 의 링크 + factory_data.json 생체 2급 카드의 노션 링크 HTTP 상태
2. 금지어 검사 — 목록은 환경변수 BANNED_WORDS (줄바꿈·쉼표 구분).
   목록이 없으면 "0건"이 아니라 "미설정"으로 보고합니다.
3. --write: 점검 결과가 지난번과 달라졌을 때만 health_status.json 저장 + meta.updatedAt 갱신

종료 코드: 0 정상 / 1 죽은 링크 또는 금지어 발견
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OPS = ROOT / "saengche-ops" / "ops_data.json"
PAGE = ROOT / "saengche-ops" / "index.html"
STATE = ROOT / "saengche-ops" / "health_status.json"
FACTORY = ROOT / "factory_data.json"
KST = timezone(timedelta(hours=9))
NOTION_HOSTS = ("notion.so", "notion.site")
# ops_data.json 에는 노션 URL이 없어 이 공장 포털 카드에서 가져옵니다.
NOTION_CARD = "sports-instructor-2-funnel"
UA = "Mozilla/5.0 (compatible; ops-healthcheck/1.0)"


def strings(node):
    if isinstance(node, dict):
        node = list(node.values())
    if isinstance(node, list):
        for item in node:
            yield from strings(item)
    elif isinstance(node, str):
        yield node


def urls_in(node):
    return [s for s in strings(node) if re.fullmatch(r"https?://\S+", s)]


def collect_urls(ops, factory):
    urls = urls_in(ops)
    for project in factory.get("projects", []):
        if project.get("id") == NOTION_CARD:
            urls += [u for u in urls_in(project)
                     if (urllib.parse.urlsplit(u).hostname or "").endswith(NOTION_HOSTS)]
    return sorted(set(urls))


def fetch(url):
    """(HTTP 코드 또는 None, 최종 URL)."""
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return response.status, response.geturl()
    except urllib.error.HTTPError as err:
        return err.code, url
    except (OSError, ValueError):
        return None, url


def check(url, retries=3, pause=5):
    """('ok' | 'fail' | 'unknown', 설명).

    fail 은 확실히 죽은 경우만, 봇 차단·타임아웃은 unknown 으로 둡니다.
    """
    target, dead = url, {404, 410}
    parts = urllib.parse.urlsplit(url)
    # 비공개 재생목록도 페이지 자체는 200 이라 oEmbed 로 확인합니다.
    if parts.hostname == "www.youtube.com" and parts.path == "/playlist":
        target = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe="")
        dead = {400, 401, 403, 404, 410}
    for attempt in range(retries):
        code, final = fetch(target)
        transient = code is None or code >= 500 or code == 429
        if not transient or attempt == retries - 1:
            break
        time.sleep(pause)
    if code is None:
        return "unknown", "연결 실패/타임아웃"
    if code in dead or code >= 500:
        return "fail", f"HTTP {code}"
    if 200 <= code < 300:
        if "/login" in urllib.parse.urlsplit(final).path:
            return "unknown", "로그인 페이지로 이동"
        return "ok", f"HTTP {code}"
    return "unknown", f"HTTP {code}"


def banned_hits(words, paths):
    """금지어 원문은 로그에 남기지 않고 (파일, 줄, 목록 번호)만 돌려줍니다."""
    hits = []
    for path in paths:
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            low = line.casefold()
            hits += [(path.relative_to(ROOT).as_posix(), number, i)
                     for i, word in enumerate(words, 1) if word.casefold() in low]
    return hits


def bump_updated_at(text, stamp):
    """JSON 서식을 보존하려고 updatedAt 값만 바꿉니다."""
    new, count = re.subn(r'("updatedAt"\s*:\s*")[^"]*(")', rf"\g<1>{stamp}\g<2>", text, count=1)
    if count != 1:
        raise ValueError("meta.updatedAt 을 찾지 못했습니다")
    json.loads(new)
    return new


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--write", action="store_true", help="결과가 바뀌면 파일 갱신")
    args = parser.parse_args()

    ops = json.loads(OPS.read_text(encoding="utf-8"))
    factory = json.loads(FACTORY.read_text(encoding="utf-8"))
    previous = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    old_links = previous.get("links", {})

    links, report, failed = {}, [], False
    for url in collect_urls(ops, factory):
        state, detail = check(url)
        report.append(f"| {state.upper()} | {detail} | {url} |")
        if state == "fail":
            failed = True
            print(f"::error::죽은 링크 {detail} {url}")
        elif state == "unknown":
            print(f"::warning::확인 불가 {detail} {url}")
        # 확인 불가는 직전 상태를 유지해 일시 오류가 '변화'로 잡히지 않게 합니다.
        links[url] = old_links.get(url, "unknown") if state == "unknown" else state

    words = [w.strip() for w in re.split(r"[,\n]", os.environ.get("BANNED_WORDS", "")) if w.strip()]
    if words:
        hits = banned_hits(words, [OPS, PAGE])
        for name, line, index in hits:
            print(f"::error file={name},line={line}::금지어 {index}번 발견")
        failed = failed or bool(hits)
        banned = {"words": len(words), "hits": len(hits)}
        summary = f"금지어 {len(words)}종 검사: {len(hits)}건"
    else:
        banned = previous.get("banned")
        summary = "금지어 검사: 미설정 (BANNED_WORDS 없음 — 검사하지 않음)"
        print(f"::warning::{summary}")

    text = "\n".join(["## saengche-ops 일일 점검", "", summary, "",
                      "| 상태 | 응답 | URL |", "|---|---|---|", *report, ""])
    print(text)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as handle:
            handle.write(text)

    current = {"links": links, "banned": banned}
    changed = current != {"links": old_links, "banned": previous.get("banned")}
    print(f"지난 점검 대비 변화: {'있음' if changed else '없음'}")
    if args.write and changed:
        stamp = datetime.now(KST).isoformat(timespec="seconds")
        OPS.write_text(bump_updated_at(OPS.read_text(encoding="utf-8"), stamp), encoding="utf-8")
        STATE.write_text(json.dumps({"checkedAt": stamp, **current}, ensure_ascii=False, indent=2) + "\n",
                         encoding="utf-8")
        print(f"갱신: updatedAt = {stamp}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
