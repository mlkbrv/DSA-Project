from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from morse_tree import (
    MORSE_CODE,
    build_tree,
    decode_message,
    decode_with_tree,
    encode_with_dict,
    node_to_json,
)

app = FastAPI(title="Morse binary tree API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_tree_root = build_tree()


class EncodeBody(BaseModel):
    text: str = Field(..., min_length=1, description="Plain text (A–Z, 0–9, spaces)")


class DecodeBody(BaseModel):
    morse: str = Field(..., min_length=1, description="Morse with space between letters, three spaces between words")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/tree")
def get_tree():
    return node_to_json(_tree_root)


@app.get("/api/morse-table")
def morse_table():
    return {"letters": MORSE_CODE, "count": len(MORSE_CODE)}


@app.post("/api/encode")
def encode(body: EncodeBody):
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail={"message": "Введите непустой текст"})
    morse, errors = encode_with_dict(text)
    return {"morse": morse, "method": "dictionary", "errors": errors}


@app.post("/api/decode")
def decode(body: DecodeBody):
    raw = body.morse.strip()
    if not raw:
        raise HTTPException(status_code=400, detail={"message": "Пустая строка Морзе"})
    text, errors = decode_message(_tree_root, raw)
    return {"text": text, "method": "binary_tree", "errors": errors}


@app.post("/api/compare")
def compare(body: EncodeBody):
    """Encode via dict; same symbols could be decoded via tree — illustrates roles."""
    plain = body.text.strip()
    if not plain:
        raise HTTPException(status_code=400, detail={"message": "Введите непустой текст"})
    morse, enc_err = encode_with_dict(plain)
    if enc_err:
        raise HTTPException(
            status_code=400,
            detail={"message": "Cannot compare — fix input", "errors": enc_err},
        )
    words = morse.split("   ")
    decoded_parts: list[str] = []
    tree_errors: list[str] = []
    for wi, w in enumerate(words):
        letters = w.split()
        chars: list[str] = []
        for li, code in enumerate(letters):
            ch, err = decode_with_tree(_tree_root, code)
            chars.append(ch)
            for e in err:
                tree_errors.append(f"Word {wi + 1}, token {li + 1}: {e}")
        decoded_parts.append("".join(chars))
    roundtrip = " ".join(decoded_parts)
    return {
        "input": plain.upper(),
        "morse": morse,
        "roundtrip_tree": roundtrip,
        "encode_is_dictionary_o1": True,
        "decode_is_tree_path": True,
        "tree_errors": tree_errors,
        "note": "Encoding uses a flat map (fast). Decoding walks the trie (no giant reverse table).",
    }
