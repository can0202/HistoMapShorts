"""Local OpenAI-compatible VieNeu-TTS v3 Turbo HTTP server for HistoMap Shorts.

Runs on http://127.0.0.1:8000 and exposes:
  - GET  /health
  - POST /v1/audio/speech  ({ input, voice, model, response_format }) -> audio/wav
"""

from __future__ import annotations

import argparse
import io
import os
import threading
from typing import Optional

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import soundfile as sf
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
from vieneu import Vieneu

VOICE_ALIASES: dict[str, str] = {
    "Binh": "Thanh Bình",
    "Ngoc": "Ngọc Huyền",
    "Tuyen": "Phạm Tuyên",
    "Doan": "Thục Đoan",
    "Khoi": "Anh Khôi",
    "MinhQuan": "Minh Quân Pro",
    "TrucLy": "Trúc Ly",
    "MaiAnh": "Mai Anh",
    "ThuyDung": "Thùy Dung",
}


class SpeechRequest(BaseModel):
    input: str
    voice: str = "Thanh Bình"
    model: Optional[str] = "vieneu-tts-v3-turbo"
    response_format: Optional[str] = "wav"


def create_app(mode: str = "v3turbo") -> FastAPI:
    app = FastAPI(title="HistoMap VieNeu-TTS Local Server")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    tts = Vieneu(mode=mode)
    infer_lock = threading.Lock()
    available_voices = {v[1] for v in tts.list_preset_voices()}

    def resolve_voice(voice_id: str) -> str:
        mapped = VOICE_ALIASES.get(voice_id, voice_id)
        if mapped in available_voices:
            return mapped
        return "Thanh Bình" if "Thanh Bình" in available_voices else next(iter(available_voices))

    @app.get("/health")
    def health() -> dict[str, object]:
        return {"ok": True, "mode": mode, "sample_rate": tts.sample_rate}

    @app.post("/v1/audio/speech")
    def speech(req: SpeechRequest) -> Response:
        text = req.input.strip()
        if not text:
            raise HTTPException(status_code=400, detail="Input text must not be empty.")

        voice_name = resolve_voice(req.voice.strip())
        with infer_lock:
            wav = tts.infer(text, voice=voice_name)

        buf = io.BytesIO()
        sf.write(buf, wav, tts.sample_rate, format="WAV", subtype="PCM_16")
        return Response(content=buf.getvalue(), media_type="audio/wav")

    return app


def main() -> None:
    parser = argparse.ArgumentParser(description="Run local VieNeu-TTS server for HistoMap Shorts")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--mode", default="v3turbo")
    args = parser.parse_args()

    app = create_app(mode=args.mode)
    uvicorn.run(app, host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
