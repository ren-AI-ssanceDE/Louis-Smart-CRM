# 🎤 Voice Control (Voice & STT)

> 🇩🇪 **Deutsch:** [🎤 Sprachsteuerung (Voice & STT)](../Readme%20Sprachsteuerung%20%28Voice%20%26%20STT%29.md)

> **History:** This document was originally an implementation plan ("Whisper Voice Integration", 18 June 2026). The integration is **implemented** — the content has been updated to the current state (December 2026).

---

# 🧑‍💼 Part 1 — For Users (plain English)

## What is voice control?

You can **talk to Louis Smart CRM** instead of typing:

* **In the web chat (Louis AI Studio):** A microphone button in the chat input captures your speech (with a level indicator) — the system converts it to text and Louis processes it.
* **In Telegram:** Send Louis a **voice message** — he understands it and replies.

**Example:** You say *"Create a contact Julia Sommer, email julia@sommer.de"* — Louis transcribes it, understands it and creates the draft (which you approve).

## Where does speech recognition run?

| Option | Advantage | Note |
|---|---|---|
| **Local (recommended)** | Your audio data never leaves the company — full GDPR control | Runs as a Docker container (Whisper) on your system |
| **Cloud (OpenAI Whisper)** | No own server required | Only with explicit approval; data is sent to the provider |

## Setup (one-time, ~5 minutes)

1. Open **Admin → Louis AI → Speech Recognition**.
2. **Choose a provider:** Local (recommended) or OpenAI.
3. For local operation: choose the language (default: German) — model size depending on your machine's performance.
4. Save and verify with a test recording — done.

## Good to know

* **GDPR-friendly:** Local operation means your voice recordings stay with you.
* **Resources:** Speech recognition needs compute power. On smaller machines choose a smaller model (`tiny`/`base`) or CPU mode — slower, but it works everywhere.
* **Domain terms:** The system is trained on CRM terms ("e-invoice", "contact", "workflow" …) — they are recognised reliably.

---

# 🔧 Part 2 — For Developers (technical details)

## 1. Goal & Approach

* **Accurate transcription**: Whisper (`large-v3` or optimised derivatives) delivers verbatim transcriptions with correct grammar, domain terms and punctuation.
* **Full sovereignty**: Locally hosted Whisper server (`speaches`/`faster-whisper`) — audio data does not leave the company.
* **Two channels**:
  1. **Web interface (Louis AI Studio)**: Audio recorder with microphone UI in the chat input (`src/pages/LouisAi.tsx`)
  2. **Telegram Bot Gate**: Processing of voice messages (`.ogg`/Opus)

## 2. Architecture

```
+----------------------------------+   +----------------------------------+
| Louis CRM Web UI                 |   | telegram-bot-gate                |
| - MediaRecorder API (WebM/Ogg)   |   | - Receives message.voice         |
| - Microphone UI with level meter |   | - Downloads .ogg                 |
+----------------+-----------------+   +----------------+-----------------+
                 | (Upload request)                    | (Multipart POST)
                 v                                     v
+-----------------------------------------------------------------------+
|                    Louis CRM Backend                                  |
|  - REST: POST /api/voice/transcribe (Multer)                          |
|  - Conversion via ffmpeg (if necessary)                               |
|  - Reads the STT configuration (sys_integrations_stt_config)          |
+------------------------------------+----------------------------------+
                                     | (HTTP API call)
                                     v
+-----------------------------------------------------------------------+
|                    STT Engine (Whisper)                               |
|  - Local Docker container: speaches (faster-whisper, :8000)           |
|  - OR OpenAI Whisper (only with explicit approval)                    |
+------------------------------------+----------------------------------+
                                     | (Response text)
                                     v
+-----------------------------------------------------------------------+
|                    Louis AI Orchestrator                              |
|  - Passes the transcript to the ReAct loop                            |
+-----------------------------------------------------------------------+
```

## 3. Configuration (Admin panel → Louis AI → Speech Recognition)

| Field | Meaning | Default |
|---|---|---|
| `sttProvider` | `disabled` / `local-whisper` / `openai-whisper` | `disabled` |
| `sttEndpoint` | e.g. `http://localhost:8000/v1/audio/transcriptions` | local |
| `sttApiKey` | optional, encrypted | — |
| `sttModel` | e.g. `whisper-1` or `large-v3` | `whisper-1` |
| `sttLanguage` | Language code | `de` |
| `sttPrompt` | Initial prompt for domain terms ("Louis, CRM, contact, company, workflow, BWA, e-invoice, invoices") | set |
| `sttDevice` | `auto` / `cpu` / `cuda` | `auto` |
| `sttQuantization` | `none` / `float16` / `int8` / `int8_float16` | `none` |
| `sttUnloadLlmOnDemand` | Unload the LLM from VRAM before transcription | `false` |
| `sttFallbackOnCpu` | CPU fallback when VRAM > 95 % | `false` |

Management: `settingsRouter` → `getSTTSettings` / `saveSTTSettings` (adminProcedure). **No hardcoded settings** — everything is DB-backed.

## 4. Local STT Setup (Docker Compose)

```yaml
# Addition/excerpt from docker-compose.yml
whisper:
  image: ghcr.io/speaches-ai/speaches:latest-cpu   # or -cuda
  container_name: louis-whisper-server
  restart: unless-stopped
  ports:
    - "8000:8000"
  environment:
    - WHISPER_MODEL=tiny        # e.g. tiny/base/small/medium/large-v3
    - CPU_THREADS=4
  volumes:
    - whisper_models:/home/ubuntu/.cache/huggingface/hub
```

## 5. Resource & VRAM Considerations (local operation)

* **VRAM bottleneck**: Running local LLMs and Whisper `large-v3` at the same time can cause OOM (VRAM ≈ 95 %).
* **All solutions are configurable in the admin panel**:
  1. **Device choice & quantization**: `cpu`/`cuda`, `int8_float16`/`int8` → adjust memory requirements
  2. **Unload-on-demand**: unload the local LLM before transcription (e.g. Ollama `keep_alive=0`)
  3. **Dynamic CPU fallback**: automatic switch when VRAM > 95 %
  4. **Prioritisation**: block or (GDPR-compliant) fall back to a cloud API

## 6. Integration in Louis AI & Telegram

* **Web chat**: Audio recording in the chat input; the transcript is passed to Louis AI as a normal message.
* **Telegram**: `telegram-bot-gate` intercepts voice messages, downloads the `.ogg` file and forwards it to `/api/voice/transcribe`; the result goes into the ReAct loop.
* **Error handling**: STT failures are logged cleanly (audit), no crashes.
