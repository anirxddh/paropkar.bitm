"""
Parse a BIT Mesra NEP-2020 curriculum book (PDF) into per-course JSON.

Usage:
    python -I scripts/parse-syllabus.py <curriculum.pdf> <out.json>

Each course in the book starts with a "COURSE INFORMATION SHEET" page,
followed by its SYLLABUS (theory modules) or experiment list (labs).
The output is reviewed by hand before it is committed: the PDF layout
varies between departments, so treat this as a first pass, not truth.
"""

import json
import re
import sys

import pypdf

ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8}

# Sections that end the syllabus body. Everything after them is
# assessment / CO-PO mapping material students don't need.
STOP = re.compile(
    r"^(GAPS IN THE SYLLABUS|POS? MET THROUGH|TOPICS BEYOND|COURSE OUTCOME \(CO\) ATTAINMENT|"
    r"Course Outcome \(CO\) Attainment|DIRECT ASSESSMENT|Direct Assessment)",
    re.IGNORECASE,
)
TEXTBOOKS = re.compile(r"^(TEXT\s*BOOKS?|Text\s*books?)\s*:?", re.IGNORECASE)
REFERENCES = re.compile(r"^(REFERENCE\s*BOOKS?|Reference\s*books?)\s*:?", re.IGNORECASE)
MODULE = re.compile(r"^Module\s*[-–—]?\s*([IVX]+|\d+)\s*[:.\-–]?\s*(.*)$", re.IGNORECASE)
HOURS = re.compile(r"^\(?(\d{1,2})\)?$")
NUMBERED = re.compile(r"^(?:(\d{1,2})\s*[.)]|[\u2022\uf0a7\uf0b7\u25aa\u27a2])\s*(.+)$")
# Column-header noise printed above the module table
TABLE_HEAD = re.compile(r"^(MODULE|\(NO\. OF|LECTURE|HOURS\)|\(NO\. OF LECTURE HOURS\))$", re.IGNORECASE)
INLINE_HOURS = re.compile(r"[(\[]?\s*(\d{1,2})\s*(?:Lectures?|L|Hrs?|Hours?)\s*[)\]]?\s*:?\s*$", re.IGNORECASE)


HEADER_WORDS = {"module", "modules", "(no.", "no.", "of", "lecture", "lectures", "hours", "hours)", "(no", "/practical", "practical", "hrs", "(hrs)"}


def is_header_noise(line: str) -> bool:
    words = line.lower().replace("(", " (").split()
    return bool(words) and all(w.strip() in HEADER_WORDS or w.strip("()") in HEADER_WORDS for w in words)


def clean(s: str) -> str:
    s = re.sub(r"[\ue000-\uf8ff]", "\u2022", s)
    s = s.replace("\ufffd", "\u2013").replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    s = re.sub(r"\s+", " ", s).strip()
    # "2 nd" / "9\nth" artefacts from superscripts
    s = re.sub(r"(\d)\s+(st|nd|rd|th)\b", r"\1\2", s)
    return s


def field(text: str, label: str) -> str | None:
    m = re.search(label + r"\s*:\s*(.+)", text, re.IGNORECASE)
    return clean(m.group(1)) if m else None


def numbered_list(lines: list[str]) -> list[str]:
    """Join wrapped lines into items that start with '1.' / '2)' etc."""
    items: list[str] = []
    for line in lines:
        m = NUMBERED.match(line)
        if m:
            items.append(m.group(2))
        elif items:
            items[-1] += " " + line
    return [clean(i) for i in items if clean(i)]


def parse_course(pages: list[tuple[int, str]]) -> dict | None:
    first_page = pages[0][0]
    text = "\n".join(t for _, t in pages)
    lines = [clean(l) for l in text.splitlines()]
    lines = [l for l in lines if l and not l.startswith("=====PAGE")]

    code_m = re.search(r"Course\s*code\s*:\s*([A-Z]{2}\s?\d{5})", text, re.IGNORECASE)
    if not code_m:
        return None
    code = code_m.group(1).replace(" ", "").upper()

    title = field(text, r"Course\s*title") or ""
    prereq = field(text, r"Pre-?\s*requisite\(?s?\)?")
    sem_m = re.search(r"Semester\s*/\s*Level\s*:\s*([IVX]+)", text, re.IGNORECASE)
    semester = ROMAN.get(sem_m.group(1).upper()) if sem_m else None
    branch = field(text, r"Branch")

    cred = re.search(r"L\s*:\s*(\d)\s*T\s*:\s*(\d)\s*P\s*:\s*(\d)", text)
    credits = {"L": int(cred.group(1)), "T": int(cred.group(2)), "P": int(cred.group(3))} if cred else None

    # Course outcomes: lines starting with CO1..CO6
    outcomes: list[str] = []
    for i, line in enumerate(lines):
        m = re.match(r"^CO\s?(\d)\s*[:.\-]?\s*(.+)$", line)
        if m and len(outcomes) == int(m.group(1)) - 1 and not re.match(r"^[\d\s√]+$", m.group(2)):
            item = m.group(2)
            j = i + 1
            while j < len(lines) and not re.match(r"^(CO\s?\d|COURSE|Course|SYLLABUS|Experiment|List of)", lines[j]):
                item += " " + lines[j]
                j += 1
                if j - i > 4:
                    break
            outcomes.append(clean(item))

    # Body: from SYLLABUS / experiment list to the stop sections
    start = None
    for i, line in enumerate(lines):
        if re.match(r"^(SYLLABUS|Syllabus)\b", line) or re.match(r"^(List of Experiments|Experiment\b|Name of the Experiments)", line, re.IGNORECASE):
            start = i + 1
            break
    body = lines[start:] if start is not None else []
    end = next((i for i, l in enumerate(body) if STOP.match(l)), len(body))
    body = body[:end]

    tb_i = next((i for i, l in enumerate(body) if TEXTBOOKS.match(l) or re.match(r"^Books recommended", l, re.IGNORECASE)), None)
    ref_i = next((i for i, l in enumerate(body) if REFERENCES.match(l)), None)

    content = body[:tb_i] if tb_i is not None else body
    textbooks = numbered_list(body[tb_i + 1 : ref_i] if tb_i is not None else [])
    references = numbered_list(body[ref_i + 1 :] if ref_i is not None else [])

    modules: list[dict] = []
    for line in content:
        if TABLE_HEAD.match(line) or is_header_noise(line):
            continue
        m = MODULE.match(line)
        if m:
            n = m.group(1).upper()
            modules.append({"n": ROMAN.get(n, int(n) if n.isdigit() else len(modules) + 1),
                            "title": clean(m.group(2)), "topics": "", "hours": None})
            continue
        if not modules:
            # Some sheets print module I's topics with no "Module - I" label
            if any(MODULE.match(l) for l in content):
                modules.append({"n": 1, "title": "", "topics": "", "hours": None})
            else:
                continue
        h = HOURS.match(line)
        if h and modules[-1]["hours"] is None and modules[-1]["topics"]:
            modules[-1]["hours"] = int(h.group(1))
        elif modules[-1]["hours"] is None:
            modules[-1]["topics"] = clean(modules[-1]["topics"] + " " + line)

    tidy: list[dict] = []
    for mod in modules:
        if not mod["topics"]:
            continue  # duplicate header rows
        ih = INLINE_HOURS.search(mod["title"])
        if ih:
            mod["hours"] = mod["hours"] or int(ih.group(1))
            mod["title"] = clean(mod["title"][: ih.start()]).rstrip(":")
        if not mod["title"]:
            # "Introduction: Examples of ..." -> title "Introduction"
            head, sep, rest = mod["topics"].partition(":")
            if sep and 2 < len(head) < 70:
                mod["title"], mod["topics"] = clean(head).title() if head.isupper() else clean(head), clean(rest)
        mod["title"] = mod["title"].rstrip(":").strip()
        tidy.append(mod)
    for i, mod in enumerate(tidy, 1):
        mod["n"] = i
    modules = tidy

    experiments: list[str] = []
    if not modules:
        skip = re.compile(r"^(\(?[A-Z]\)?\s+[A-Z ]+EXPERIMENTS|No\.?$|Name of the Experiments)", re.IGNORECASE)
        experiments = numbered_list([l for l in content if not skip.match(l)])

    return {
        "code": code,
        "title": title,
        "semester": semester,
        "branch": branch,
        "credits": credits,
        "prerequisites": None if prereq in (None, "--", "-", "N/A", "Nil", "None") else prereq,
        "outcomes": outcomes,
        "modules": modules,
        "experiments": experiments,
        "textbooks": textbooks,
        "references": references,
        "sourcePage": first_page,
    }


def main(src: str, out: str) -> None:
    reader = pypdf.PdfReader(src)
    pages = [(i, p.extract_text() or "") for i, p in enumerate(reader.pages, 1)]

    starts = [i for i, (_, t) in enumerate(pages) if "COURSE INFORMATION SHEET" in t]
    courses: dict[str, dict] = {}
    for k, s in enumerate(starts):
        e = starts[k + 1] if k + 1 < len(starts) else len(pages)
        c = parse_course(pages[s:e])
        if c and c["code"] not in courses:
            courses[c["code"]] = c

    with open(out, "w", encoding="utf-8") as f:
        json.dump(courses, f, ensure_ascii=False, indent=1)

    weak = [c for c in courses.values() if not c["modules"] and not c["experiments"]]
    print(f"{len(courses)} courses written to {out}")
    print(f"{len(weak)} with no modules/experiments: {', '.join(c['code'] for c in weak) or '-'}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
