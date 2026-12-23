#!/usr/bin/env python3
"""도구 허브 카탈로그(data/tools_catalog.json) 검사기 — 표준 라이브러리만 사용

  python3 scripts/check_tools.py            # 형식 + 실제 HTTP 상태 확인
  python3 scripts/check_tools.py --offline  # 형식만 확인
  python3 scripts/check_tools.py --write    # HTTP 200 이면 live, 그 밖의 HTTP 응답이면 pending 으로 저장

"live" 인데 200 이 아니면(깨진 링크) 실패합니다. 연결 자체가 안 되면 상태를 바꾸지 않습니다.
"""
import argparse
import datetime
import json
import os
import re
import sys
import urllib.error
import urllib.request

PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "tools_catalog.json")


def schema_errors(data):
    tools = data.get("tools") if isinstance(data, dict) else None
    if not isinstance(tools, list) or not tools:
        return ["tools 배열이 비어 있습니다."]
    errors, seen = [], set()
    for i, t in enumerate(tools):
        if not isinstance(t, dict) or not all(isinstance(t.get(k), str) and t[k].strip()
                                              for k in ("id", "emoji", "name", "desc", "url", "status")):
            errors.append(f"tools[{i}]: id·emoji·name·desc·url·status 가 필요합니다.")
            continue
        if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", t["id"]) or t["id"] in seen:
            errors.append(f"tools[{i}]: id 는 중복 없는 kebab-case 여야 합니다: {t['id']}")
        seen.add(t["id"])
        if not t["url"].startswith("https://"):
            errors.append(f"{t['id']}: url 은 https:// 여야 합니다.")
        if t["status"] not in ("live", "pending"):
            errors.append(f"{t['id']}: status 는 live 또는 pending 이어야 합니다.")
    return errors


def http_status(url):
    """HTTP 상태 코드. 연결 실패는 None."""
    req = urllib.request.Request(url, headers={"User-Agent": "tools-catalog-check"})
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            return res.status
    except urllib.error.HTTPError as e:
        return e.code
    except (urllib.error.URLError, OSError):
        return None


def main():
    ap = argparse.ArgumentParser(description="도구 허브 카탈로그 검사기")
    ap.add_argument("--offline", action="store_true", help="형식만 확인")
    ap.add_argument("--write", action="store_true", help="확인한 HTTP 상태를 status 에 저장")
    args = ap.parse_args()

    with open(PATH, encoding="utf-8") as f:
        data = json.load(f)
    errors = schema_errors(data)
    changed = False
    if not errors and not args.offline:
        unreachable = 0
        for t in data["tools"]:
            code = http_status(t["url"])
            print(f"{code or '---'}  {t['status']:7}  {t['url']}")
            if code is None:
                unreachable += 1
                errors.append(f"{t['id']}: 연결 실패 — 상태를 확인하지 못했습니다.")
                continue
            actual = "live" if code == 200 else "pending"
            if args.write and actual != t["status"]:
                print(f"      → {t['id']}: {t['status']} → {actual}")
                t["status"] = actual
                changed = True
            elif t["status"] == "live" and code != 200:
                errors.append(f"{t['id']}: live 인데 HTTP {code} (깨진 링크)")
            elif t["status"] == "pending" and code == 200:
                print(f"      → {t['id']}: 배포 확인됨. status 를 live 로 바꾸세요 (--write).")
        if args.write and not unreachable:
            data["verifiedAt"] = datetime.datetime.now(
                datetime.timezone(datetime.timedelta(hours=9))).date().isoformat()
            changed = True
    if changed:
        with open(PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
    for e in errors:
        print(f"ERROR {e}")
    print("PASS ✔" if not errors else "FAIL ✘")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
