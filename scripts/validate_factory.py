#!/usr/bin/env python3
"""조조 컨텐츠 공장 — factory_data.json 검증기 (표준 라이브러리만 사용)

사용법:
  python3 scripts/validate_factory.py                 # 저장소 루트의 factory_data.json
  python3 scripts/validate_factory.py path/to/file    # 다른 파일 지정
  python3 scripts/validate_factory.py --json          # 결과를 JSON으로 출력

팀별 기여자(소라게·집게·멍게성게)가 projects 배열에 카드 1개를 추가한 뒤
이 스크립트가 통과(exit 0)하면 UI가 자동 분류·렌더링합니다.
"""
import argparse
import json
import os
import re
import sys

ALLOWED_LINK_KINDS = {"live", "dashboard", "drive", "github"}
SIGNAL_STATES = {"green", "yellow", "red"}
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:\d{2}|Z)$")
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
URL_RE = re.compile(r"^https?://[^\s]+$")


def _str(v):
    return isinstance(v, str) and v.strip() != ""


def validate(data):
    errors, warnings = [], []
    if not isinstance(data, dict):
        return ["최상위 값이 객체가 아닙니다."], warnings

    for key in ("meta", "statuses", "categories", "teams", "signals", "changelog", "projects"):
        if key not in data:
            errors.append(f"최상위 키 누락: {key}")

    meta = data.get("meta") if isinstance(data.get("meta"), dict) else {}
    for key in ("title", "version", "updatedAt", "dataAsOf", "repo", "pagesUrl"):
        if not _str(meta.get(key)):
            errors.append(f"meta.{key} 누락")
    if meta.get("updatedAt") and not ISO_RE.match(meta.get("updatedAt", "")):
        warnings.append("meta.updatedAt 은 2026-12-21T09:00:00+09:00 형식(초 단위 ISO)을 권장합니다.")
    if meta.get("dataAsOf") and not DATE_RE.match(meta.get("dataAsOf", "")):
        errors.append("meta.dataAsOf 는 YYYY-MM-DD 형식이어야 합니다.")

    statuses = data.get("statuses") if isinstance(data.get("statuses"), dict) else {}
    if not statuses:
        errors.append("statuses 가 비어 있습니다.")
    for sid, st in statuses.items():
        if not isinstance(st, dict) or not all(_str(st.get(k)) for k in ("emoji", "label", "tone")):
            errors.append(f"statuses.{sid}: emoji·label·tone 이 모두 필요합니다.")

    cat_ids = []
    for c in data.get("categories", []) if isinstance(data.get("categories"), list) else []:
        if not isinstance(c, dict) or not all(_str(c.get(k)) for k in ("id", "label", "icon")):
            errors.append(f"categories 항목 형식 오류: {c!r}")
            continue
        if c["id"] in cat_ids:
            errors.append(f"categories id 중복: {c['id']}")
        cat_ids.append(c["id"])
    if "all" not in cat_ids:
        errors.append("categories 에 id='all' 이 필요합니다.")
    real_cat_ids = [c for c in cat_ids if c != "all"]

    team_ids = []
    for t in data.get("teams", []) if isinstance(data.get("teams"), list) else []:
        if not isinstance(t, dict) or not all(_str(t.get(k)) for k in ("id", "label", "emoji", "desc")):
            errors.append(f"teams 항목 형식 오류: {t!r}")
            continue
        if t["id"] in team_ids:
            errors.append(f"teams id 중복: {t['id']}")
        team_ids.append(t["id"])
    if not team_ids:
        errors.append("teams 가 비어 있습니다 (최소 1개 필요).")
    default_team = team_ids[0] if team_ids else None

    projects = data.get("projects")
    if not isinstance(projects, list) or not projects:
        errors.append("projects 배열이 비어 있습니다.")
        projects = []

    seen_ids, seen_urls = set(), {}
    for i, p in enumerate(projects):
        tag = f"projects[{i}]"
        if not isinstance(p, dict):
            errors.append(f"{tag}: 객체가 아닙니다.")
            continue
        pid = p.get("id")
        if not _str(pid):
            errors.append(f"{tag}: id 누락")
        else:
            tag = f"projects[{i}]({pid})"
            if not ID_RE.match(pid):
                errors.append(f"{tag}: id 는 kebab-case(a-z0-9-)만 허용")
            if pid in seen_ids:
                errors.append(f"{tag}: id 중복")
            seen_ids.add(pid)

        if p.get("category") not in real_cat_ids:
            errors.append(f"{tag}: category '{p.get('category')}' 가 categories 에 없습니다.")
        if p.get("status") not in statuses:
            errors.append(f"{tag}: status '{p.get('status')}' 가 statuses 에 없습니다 ({', '.join(statuses)}).")
        if "team" in p:
            if p["team"] not in team_ids:
                errors.append(f"{tag}: team '{p['team']}' 가 teams 에 없습니다 ({', '.join(team_ids)}).")
        elif default_team:
            warnings.append(f"{tag}: team 생략 → 기본값 '{default_team}' 으로 자동 분류됩니다.")

        for key in ("emoji", "name", "summary"):
            if not _str(p.get(key)):
                errors.append(f"{tag}: {key} 누락")
        if _str(p.get("summary")) and len(p["summary"]) > 220:
            warnings.append(f"{tag}: summary 가 {len(p['summary'])}자 — 카드 앞면은 2줄로 잘리므로 140자 이내를 권장합니다.")

        tags = p.get("tags")
        if not isinstance(tags, list) or not tags or not all(_str(t) for t in tags):
            errors.append(f"{tag}: tags 는 비어 있지 않은 문자열 배열이어야 합니다.")

        if not _str(p.get("updated")) or not DATE_RE.match(p.get("updated", "")):
            errors.append(f"{tag}: updated 는 YYYY-MM-DD 형식이어야 합니다.")

        pipe = p.get("pipeline")
        if not isinstance(pipe, list) or not (1 <= len(pipe) <= 4):
            errors.append(f"{tag}: pipeline 은 1~4단계 배열이어야 합니다.")
        else:
            for j, step in enumerate(pipe):
                if not isinstance(step, dict) or not all(_str(step.get(k)) for k in ("label", "title", "desc")):
                    errors.append(f"{tag}: pipeline[{j}] 에 label·title·desc 가 필요합니다.")

        how = p.get("howTo")
        if not isinstance(how, list) or not how or not all(_str(h) for h in how):
            errors.append(f"{tag}: howTo 는 비어 있지 않은 문자열 배열이어야 합니다.")

        links = p.get("links")
        if not isinstance(links, list) or not links:
            errors.append(f"{tag}: links 가 비어 있습니다 (최소 1개).")
        else:
            for j, l in enumerate(links):
                if not isinstance(l, dict) or not all(_str(l.get(k)) for k in ("label", "kind", "url")):
                    errors.append(f"{tag}: links[{j}] 에 label·kind·url 이 필요합니다.")
                    continue
                if l["kind"] not in ALLOWED_LINK_KINDS:
                    errors.append(f"{tag}: links[{j}].kind '{l['kind']}' 는 {sorted(ALLOWED_LINK_KINDS)} 중 하나여야 합니다.")
                if not URL_RE.match(l["url"]):
                    errors.append(f"{tag}: links[{j}].url 이 http(s) URL 이 아닙니다: {l['url']!r}")
                seen_urls.setdefault(l["url"], pid)

    # signals (실시간 신호등 배너)
    signals = data.get("signals")
    if not isinstance(signals, dict):
        errors.append("signals 는 객체여야 합니다.")
    else:
        if not _str(signals.get("updatedAt")) or not ISO_RE.match(signals.get("updatedAt", "")):
            errors.append("signals.updatedAt 은 초 단위 ISO 시각이어야 합니다.")
        items = signals.get("items")
        if not isinstance(items, list) or not items:
            errors.append("signals.items 가 비어 있습니다.")
        else:
            sids = set()
            for i, it in enumerate(items):
                stag = f"signals.items[{i}]"
                if not isinstance(it, dict) or not all(_str(it.get(k)) for k in ("id", "label", "emoji", "state", "value", "detail", "href")):
                    errors.append(f"{stag}: id·label·emoji·state·value·detail·href 가 필요합니다.")
                    continue
                if it["id"] in sids:
                    errors.append(f"{stag}: id 중복 '{it['id']}'")
                sids.add(it["id"])
                if it["state"] not in SIGNAL_STATES:
                    errors.append(f"{stag}: state '{it['state']}' 는 green|yellow|red 중 하나여야 합니다.")
                href = it["href"]
                if not (URL_RE.match(href) or href.startswith("#")):
                    errors.append(f"{stag}: href 는 http(s) URL 또는 #앵커여야 합니다: {href!r}")
                if it.get("jump") and it["jump"] not in cat_ids:
                    errors.append(f"{stag}: jump '{it['jump']}' 가 categories 에 없습니다.")

    # changelog
    for i, c in enumerate(data.get("changelog", []) if isinstance(data.get("changelog"), list) else []):
        if not isinstance(c, dict) or not _str(c.get("date")) or not _str(c.get("text")):
            errors.append(f"changelog[{i}]: date·text 가 필요합니다.")
            continue
        if not DATE_RE.match(c["date"]):
            errors.append(f"changelog[{i}]: date 는 YYYY-MM-DD 형식이어야 합니다.")
        if c.get("id") and c["id"] not in seen_ids:
            warnings.append(f"changelog[{i}]: id '{c['id']}' 가 projects 에 없습니다.")

    # metrics.assets 합계 일치 (있을 때만)
    metrics = data.get("metrics")
    if isinstance(metrics, dict) and isinstance(metrics.get("assets"), dict):
        total = metrics["assets"].get("total")
        if isinstance(total, int) and total != len(projects):
            errors.append(f"metrics.assets.total({total}) 이 projects 수({len(projects)})와 다릅니다.")
        for st in ("live", "auto", "repo"):
            actual = sum(1 for p in projects if isinstance(p, dict) and p.get("status") == st)
            if isinstance(metrics["assets"].get(st), int) and metrics["assets"][st] != actual:
                errors.append(f"metrics.assets.{st}({metrics['assets'][st]}) 이 실제 {st} 수({actual})와 다릅니다.")

    return errors, warnings


def main():
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ap = argparse.ArgumentParser(description="factory_data.json 검증기")
    ap.add_argument("path", nargs="?", default=os.path.join(here, "factory_data.json"))
    ap.add_argument("--json", action="store_true", help="결과를 JSON으로 출력")
    args = ap.parse_args()

    try:
        with open(args.path, encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:  # noqa: BLE001
        print(f"FAIL — JSON 파싱 실패: {e}", file=sys.stderr)
        sys.exit(1)

    errors, warnings = validate(data)
    projects = data.get("projects", []) if isinstance(data, dict) else []
    by_status, by_team = {}, {}
    default_team = (data.get("teams") or [{}])[0].get("id")
    for p in projects:
        if isinstance(p, dict):
            by_status[p.get("status")] = by_status.get(p.get("status"), 0) + 1
            team = p.get("team") or default_team
            by_team[team] = by_team.get(team, 0) + 1

    if args.json:
        print(json.dumps({
            "ok": not errors, "projects": len(projects), "byStatus": by_status,
            "byTeam": by_team, "errors": errors, "warnings": warnings,
        }, ensure_ascii=False, indent=2))
    else:
        print(f"projects: {len(projects)} · status: {by_status} · team: {by_team}")
        for w in warnings:
            print(f"WARN  {w}")
        for e in errors:
            print(f"ERROR {e}")
        print("PASS ✔" if not errors else f"FAIL ✘ ({len(errors)} error, {len(warnings)} warning)")
    sys.exit(0 if not errors else 1)


if __name__ == "__main__":
    main()
