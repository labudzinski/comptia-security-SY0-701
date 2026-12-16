#!/usr/bin/env python3
"""Inline styles, question data and scripts into a single static index.html.

Usage (from the site folder):  python3 "<path>/tools/build.py"
"""
import json
import os
import sys
from pathlib import Path

ROOT = Path(os.environ.get("SITE_ROOT", Path.cwd())).resolve()  # site folder with src/ and data/
SRC = ROOT / "src"
DOMAINS = {
    "1": "1.0 General Security Concepts",
    "2": "2.0 Threats, Vulnerabilities, and Mitigations",
    "3": "3.0 Security Architecture",
    "4": "4.0 Security Operations",
    "5": "5.0 Security Program Management and Oversight",
}
OBJECTIVES = {
    "1.1": "Compare and contrast various types of security controls.",
    "1.2": "Summarize fundamental security concepts.",
    "1.3": "Explain the importance of change management processes and the impact to security.",
    "1.4": "Explain the importance of using appropriate cryptographic solutions.",
    "2.1": "Compare and contrast common threat actors and motivations.",
    "2.2": "Explain common threat vectors and attack surfaces.",
    "2.3": "Explain various types of vulnerabilities.",
    "2.4": "Given a scenario, analyze indicators of malicious activity.",
    "2.5": "Explain the purpose of mitigation techniques used to secure the enterprise.",
    "3.1": "Compare and contrast security implications of different architecture models.",
    "3.2": "Given a scenario, apply security principles to secure enterprise infrastructure.",
    "3.3": "Compare and contrast concepts and strategies to protect data.",
    "3.4": "Explain the importance of resilience and recovery in security architecture.",
    "4.1": "Given a scenario, apply common security techniques to computing resources.",
    "4.2": "Explain the security implications of proper hardware, software, and data asset management.",
    "4.3": "Explain various activities associated with vulnerability management.",
    "4.4": "Explain security alerting and monitoring concepts and tools.",
    "4.5": "Given a scenario, modify enterprise capabilities to enhance security.",
    "4.6": "Given a scenario, implement and maintain identity and access management.",
    "4.7": "Explain the importance of automation and orchestration related to secure operations.",
    "4.8": "Explain appropriate incident response activities.",
    "4.9": "Given a scenario, use data sources to support an investigation.",
    "5.1": "Summarize elements of effective security governance.",
    "5.2": "Explain elements of the risk management process.",
    "5.3": "Explain the processes associated with third-party risk assessment and management.",
    "5.4": "Summarize elements of effective security compliance.",
    "5.5": "Explain types and purposes of audits and assessments.",
    "5.6": "Given a scenario, implement security awareness practices.",
}
SCRIPTS = ["util.js", "pbqs.js", "pbqs2.js", "pbqsim.js", "pbqsim2.js", "pbqsim3.js", "mrqs.js", "bank.js", "pbq.js", "compose.js", "items.js", "exam.js", "results.js", "practice.js", "app.js"]

TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="CompTIA Security+ SY0-701 practice exam simulator: randomized exam forms with PBQs, multiple-response items, 90-minute timer, review screen and score report.">
<title>Security+ SY0-701 practice exam</title>
<style>
{css}
</style>
</head>
<body>
<div id="app" aria-live="polite"></div>
<noscript>This exam simulator requires JavaScript.</noscript>
<script>
window.EXAM_DATA = {data};
</script>
{scripts}
</body>
</html>
"""


def script_safe(text: str) -> str:
    """Prevent '</script>' inside data or code from closing the inline <script> block."""
    return text.replace("</", "<\\/")


def main() -> None:
    if not (ROOT / "src").is_dir():
        sys.exit("Run from the site folder (containing src/ and data/) or set SITE_ROOT.")
    raw = json.loads((ROOT / "data" / "questions.json").read_text(encoding="utf-8"))
    questions = [{k: q[k] for k in ("id", "q", "o", "a", "e", "d", "obj")} for q in raw["questions"]]
    data = json.dumps({"questions": questions, "pools": raw["pools"], "domains": DOMAINS, "objectives": OBJECTIVES},
                      ensure_ascii=False, separators=(",", ":"))
    scripts = "\n".join(
        "<script>\n%s\n</script>" % script_safe((SRC / name).read_text(encoding="utf-8")) for name in SCRIPTS)
    html = TEMPLATE.format(css=(SRC / "styles.css").read_text(encoding="utf-8"),
                           data=script_safe(data), scripts=scripts)
    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print("wrote %s (%d KB)" % (out, len(html.encode("utf-8")) // 1024))


if __name__ == "__main__":
    main()
