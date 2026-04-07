"""Binary trie for Morse: '.' = left, '-' = right."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


MORSE_CODE: dict[str, str] = {
    "A": ".-",
    "B": "-...",
    "C": "-.-.",
    "D": "-..",
    "E": ".",
    "F": "..-.",
    "G": "--.",
    "H": "....",
    "I": "..",
    "J": ".---",
    "K": "-.-",
    "L": ".-..",
    "M": "--",
    "N": "-.",
    "O": "---",
    "P": ".--.",
    "Q": "--.-",
    "R": ".-.",
    "S": "...",
    "T": "-",
    "U": "..-",
    "V": "...-",
    "W": ".--",
    "X": "-..-",
    "Y": "-.--",
    "Z": "--..",
    "0": "-----",
    "1": ".----",
    "2": "..---",
    "3": "...--",
    "4": "....-",
    "5": ".....",
    "6": "-....",
    "7": "--...",
    "8": "---..",
    "9": "----.",
}


@dataclass
class Node:
    value: str | None = None
    left: Node | None = None
    right: Node | None = None


def build_tree(codes: dict[str, str] | None = None) -> Node:
    root = Node()
    mapping = codes if codes is not None else MORSE_CODE
    for letter, code in mapping.items():
        current = root
        for symbol in code:
            if symbol == ".":
                if current.left is None:
                    current.left = Node()
                current = current.left
            elif symbol == "-":
                if current.right is None:
                    current.right = Node()
                current = current.right
            else:
                raise ValueError(f"Invalid Morse symbol in table: {symbol!r}")
        current.value = letter
    return root


def node_to_json(node: Node | None) -> dict[str, Any] | None:
    if node is None:
        return None
    return {
        "value": node.value,
        "left": node_to_json(node.left),
        "right": node_to_json(node.right),
    }


def decode_with_tree(root: Node, morse: str) -> tuple[str, list[str]]:
    """Decode a single Morse token (no spaces inside). Returns (char or '?', errors)."""
    errors: list[str] = []
    current = root
    for i, symbol in enumerate(morse):
        if symbol == ".":
            current = current.left if current else None
        elif symbol == "-":
            current = current.right if current else None
        else:
            errors.append(f"Invalid symbol {symbol!r} at position {i}")
            return "?", errors
        if current is None:
            errors.append(f"No branch for {symbol!r} at position {i}")
            return "?", errors
    if current.value is None:
        errors.append("Path ends at empty node (incomplete code)")
        return "?", errors
    return current.value, errors


def decode_message(root: Node, morse_string: str) -> tuple[str, list[str]]:
    all_errors: list[str] = []
    words = morse_string.strip().split("   ")
    out_words: list[str] = []
    for wi, word in enumerate(words):
        if not word.strip():
            continue
        letters = word.split()
        chars: list[str] = []
        for li, code in enumerate(letters):
            ch, err = decode_with_tree(root, code)
            chars.append(ch)
            for e in err:
                all_errors.append(f"Word {wi + 1}, letter {li + 1}: {e}")
        out_words.append("".join(chars))
    return " ".join(out_words), all_errors


def encode_with_dict(text: str) -> tuple[str, list[str]]:
    """Encode using letter → pattern map O(1) per character."""
    errors: list[str] = []
    words_out: list[str] = []
    for word in text.upper().split():
        letters: list[str] = []
        for i, c in enumerate(word):
            if c == " ":
                continue
            code = MORSE_CODE.get(c)
            if code is None:
                errors.append(f"Unsupported character {c!r} at position {i}")
                letters.append("?")
            else:
                letters.append(code)
        words_out.append(" ".join(letters))
    return "   ".join(words_out), errors

