#!/usr/bin/env python3
"""A page reader's job log holds the course and program text it came for. Contact lines stay on the college's own page.

    with text_only_log():
        print(page_text)

A short line with an email address reads as CONTACT. In a long paragraph, or a line of JSON, the address alone gives way
to ADDRESS, so the paragraph keeps its text and the JSON still parses. A page that gives students a college contact reads
the college's own page or the CPL coordinators' list, never a log.
"""
from __future__ import annotations

import contextlib
import re
import sys

EMAIL = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9._%+'’-]*[A-Za-z0-9])?(?:@|%40)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
CONTACT = "[contact line]"
ADDRESS = "[address]"
SHORT = 200


def text_only(text: str) -> str:
    """The text with each contact line named as one, and each address inside a longer line taken out."""
    if "@" not in text and "%40" not in text:
        return text
    out = []
    for line in text.split("\n"):
        if EMAIL.search(line):
            whole = len(line) <= SHORT and line.lstrip()[:1] not in ("{", "[", '"')
            line = CONTACT if whole else EMAIL.sub(ADDRESS, line)
        out.append(line)
    return "\n".join(out)


class TextOnly:
    """A stream that writes text_only of what it is given; everything else is the stream's own."""

    def __init__(self, stream):
        self.stream = stream

    def write(self, text: str) -> int:
        self.stream.write(text_only(text))
        return len(text)

    def __getattr__(self, name: str):
        return getattr(self.stream, name)


@contextlib.contextmanager
def text_only_log():
    was = sys.stdout
    sys.stdout = TextOnly(was)
    try:
        yield sys.stdout
    finally:
        sys.stdout = was
