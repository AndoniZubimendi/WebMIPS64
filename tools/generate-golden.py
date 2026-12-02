#!/usr/bin/env python3
"""Generate WebMIPS64 golden traces from the QtMips64 C++ oracle.

Usage:
    python3 tools/generate-golden.py [--oracle PATH] [--no-gzip] [--case NAME]

The manifest is testdata/manifest.json.  Each case runs the oracle and writes
testdata/golden/<case with '/' replaced by '__'>.trace.gz (or .trace).
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_oracle(explicit: str | None) -> Path:
    if explicit:
        path = Path(explicit)
        if not path.is_absolute():
            path = ROOT / path
        if path.exists():
            return path
        raise SystemExit(f"oracle not found: {path}")

    candidates = [
        ROOT / "build" / "oracle" / "webmips64-oracle",
        ROOT / "build-oracle" / "webmips64-oracle",
        ROOT / "tools" / "oracle" / "build" / "webmips64-oracle",
    ]
    for path in candidates:
        if path.exists():
            return path
    raise SystemExit(
        "oracle not found; build it first with:\n"
        "  cmake -S tools/oracle -B build/oracle -G Ninja -DCMAKE_BUILD_TYPE=Release\n"
        "  cmake --build build/oracle"
    )


def load_manifest() -> dict:
    path = ROOT / "testdata" / "manifest.json"
    with path.open(encoding="utf-8") as fh:
        data = json.load(fh)
    if data.get("version") != 1:
        raise SystemExit(f"unsupported manifest version in {path}")
    return data


def trace_name(case_name: str) -> str:
    return case_name.replace("/", "__")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--oracle", help="path to webmips64-oracle")
    parser.add_argument("--no-gzip", action="store_true", help="write plain .trace files")
    parser.add_argument("--case", help="only generate cases whose name contains this text")
    parser.add_argument("--keep", action="store_true", help="keep old traces not in the manifest")
    parser.add_argument("--check", action="store_true",
                        help="compare with existing traces instead of writing")
    args = parser.parse_args()

    oracle = find_oracle(args.oracle)
    manifest = load_manifest()
    out_dir = ROOT / "testdata" / "golden"
    out_dir.mkdir(parents=True, exist_ok=True)

    cases = manifest["cases"]
    if args.case:
        cases = [c for c in cases if args.case in c["name"]]
        if not cases:
            raise SystemExit(f"no cases match {args.case!r}")

    wanted = set()
    manifest_lines = [
        "# name | program | flags | input | max | sha256 | bytes",
    ]
    failures = 0

    for case in cases:
        name = case["name"]
        program = ROOT / case["program"]
        if not program.exists():
            print(f"FAIL {name}: program not found: {program}", file=sys.stderr)
            failures += 1
            continue

        cmd = [str(oracle), str(program), "--max", str(case["max"])]
        if case.get("input"):
            input_path = ROOT / case["input"]
            if not input_path.exists():
                print(f"FAIL {name}: input not found: {input_path}", file=sys.stderr)
                failures += 1
                continue
            cmd += ["--input", str(input_path)]
        cmd += case.get("flags", [])

        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True)
        if proc.returncode != 0:
            print(f"FAIL {name}: oracle exit {proc.returncode}", file=sys.stderr)
            print(proc.stderr.decode("utf-8", "replace"), file=sys.stderr)
            failures += 1
            continue

        data = proc.stdout
        if b"ASM ERR" not in data and b"\nEND " not in data:
            print(f"FAIL {name}: trace has no END", file=sys.stderr)
            failures += 1
            continue

        suffix = ".trace" if args.no_gzip else ".trace.gz"
        filename = trace_name(name) + suffix
        wanted.add(filename)
        target = out_dir / filename

        if args.check:
            if not target.exists():
                print(f"FAIL {name}: missing {target}", file=sys.stderr)
                failures += 1
                continue
            old = gzip.decompress(target.read_bytes()) if target.suffix == ".gz" else target.read_bytes()
            if old != data:
                print(f"FAIL {name}: trace differs from {target.name}", file=sys.stderr)
                failures += 1
                continue
        elif args.no_gzip:
            target.write_bytes(data)
        else:
            with target.open("wb") as fh:
                with gzip.GzipFile(filename="", mode="wb", fileobj=fh, mtime=0,
                                   compresslevel=9) as gz:
                    gz.write(data)

        digest = hashlib.sha256(data).hexdigest()
        flags = " ".join(case.get("flags", [])) or "(none)"
        inp = case.get("input") or "-"
        manifest_lines.append(
            f"{name} | {case['program']} | {flags} | {inp} | {case['max']} | {digest} | {len(data)}"
        )
        print(f"ok   {name:45} {len(data):8} bytes")

    if not args.check and not args.keep:
        for old in out_dir.glob("*.trace*"):
            if old.name not in wanted:
                old.unlink()
                print(f"rm   {old.name}")

    if not args.check:
        (out_dir / "MANIFEST.txt").write_text("\n".join(manifest_lines) + "\n", encoding="utf-8")
        print(f"\n{len(cases) - failures}/{len(cases)} cases generated in {out_dir}")
    else:
        print(f"\n{len(cases) - failures}/{len(cases)} cases match in {out_dir}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
