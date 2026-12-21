#!/usr/bin/env python3
"""chibi.js（chibi-tts + chibi-yomi のブラウザ内音声合成）を生成する。

元スペースと同じ方法: npm chibi-runtime (Apache-2.0) の wasm-bindgen
モジュール（SIMD版）を直接使い、モデルは初回だけ Hugging Face から
取得してブラウザのキャッシュに保存する。解説記事:
https://nyosegawa.com/posts/chibi-tts-and-chibi-yomi/

このWeb版はバンドラなしの静的サイトで、GitHubへのアップロードも
テキストファイルのみのため、.wasm は base64 で chibi.js に埋め込む
（bg.js / tachie*.js と同じ方式）。chibi.js は設定で chibi-tts を
選んだときだけ読み込まれるので、初期表示は重くならない。

使い方:
  python3 build-chibi.py [chibi-runtime のパス]
  既定: ../ts-spaces/sosiyagefeng-homuhua-mian/node_modules/chibi-runtime
"""
import base64
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
RUNTIME = pathlib.Path(
    sys.argv[1]
    if len(sys.argv) > 1
    else HERE / "../ts-spaces/sosiyagefeng-homuhua-mian/node_modules/chibi-runtime"
).resolve()


def read(p: pathlib.Path) -> str:
    return p.read_text(encoding="utf-8")


def wrap_glue(path: pathlib.Path, exports: list[str]) -> str:
    """wasm-bindgen の ES モジュールを、名前が衝突しない関数に包む。"""
    src = read(path)
    src = re.sub(r"^/\* @ts-self-types.*\*/\n", "", src)
    src = re.sub(r"^export \{[^}]*\};?\s*$", "", src, flags=re.M)
    src = re.sub(r"^export ", "", src, flags=re.M)
    # 通常スクリプトとして読み込むため import.meta は使えない。
    # .wasm は常にバイト列で渡すので、この既定パスには入らない。
    src = re.sub(r"new URL\('[^']+', import\.meta\.url\)", "''", src)
    assert not re.search(r"^export ", src, re.M), f"export が残っています: {path}"
    body = "\n".join("  " + line if line else line for line in src.splitlines())
    ret = ", ".join(exports)
    return body + f"\n  return {{ {ret} }};\n"


def b64(path: pathlib.Path) -> str:
    data = base64.b64encode(path.read_bytes()).decode()
    return "\n".join(data[i : i + 100] for i in range(0, len(data), 100))


frontend = read(RUNTIME / "js/frontend.js")
frontend = re.sub(r"^export \{[^}]*\};?\s*$", "", frontend, flags=re.M)
assert not re.search(r"^export ", frontend, re.M)

tts_glue = wrap_glue(
    RUNTIME / "dist/tts/web/simd/chibi_tts.js",
    ["Synthesizer", "reserve", "wasm_memory", "default: __wbg_init"],
)
yomi_glue = wrap_glue(
    RUNTIME / "dist/yomi/web/simd/chibi_yomi.js",
    ["Reader", "reserve", "wasm_memory", "default: __wbg_init"],
)
tts_wasm = b64(RUNTIME / "dist/tts/web/simd/chibi_tts_bg.wasm")
yomi_wasm = b64(RUNTIME / "dist/yomi/web/simd/chibi_yomi_bg.wasm")

out = f'''// chibi-tts（ブラウザ内だけで動く日本語音声合成）の読み上げ。
// 解説: https://nyosegawa.com/posts/chibi-tts-and-chibi-yomi/
// npm chibi-runtime（Apache-2.0）の wasm-bindgen モジュール（SIMD版）と
// js/frontend.js を埋め込んだ生成ファイル。手で編集せず build-chibi.py で再生成する。
// モデル（chibi-yomi 6.8MB + chibi-tts int4 3.1MB + 英単語辞書）は初回だけ
// Hugging Face から取得してブラウザのキャッシュに保存される。
// 読み上げるテキストはサーバーへ送らない。声は mio / yamato。
// 通常スクリプトとして読み込まれ、window.ChibiTTS に公開される
// （動的importに依存しないため古いSafariやfile://でも動く）。
(function () {{
'use strict';

/* ---------- chibi-runtime js/frontend.js（Apache-2.0） ---------- */
{frontend}
/* ---------- Speaker（chibi-runtime js/tts.mjs の Speaker を移植） ---------- */
const PITCH_MARKS = ["", "L", "H", "F"];
const PEAK = 0.99;
class Speaker {{
  constructor(synthesizer, readerObj) {{
    this.synthesizer = synthesizer;
    this.reader = readerObj;
    this.voices = synthesizer.voices();
    this.sampleRate = synthesizer.sample_rate();
    this.maxTokens = synthesizer.max_tokens();
    this.pitchValues = synthesizer.pitch_values();
    this.frontend = reader(synthesizer.symbols());
  }}
  utterances(sentence) {{
    const layer = JSON.parse(this.reader.read_layer1(sentence.normalize("NFKC").trim()));
    const result = layer.symbols.length ? this.frontend.fromLayer1(layer.symbols, layer.pitch, this.pitchValues) : null;
    if (!result) return [];
    if (result.ids.length <= this.maxTokens - 12) {{
      return [{{ ids: result.ids, stress: result.stress, text: result.symbols.map((s, i) => s + PITCH_MARKS[result.stress[i]]).join(" ") }}];
    }}
    return shorter(sentence).flatMap((part) => this.utterances(part));
  }}
  synthesize(utterance, {{ voice = 0, speed = 1 }} = {{}}) {{
    const index = typeof voice === "number" ? voice : this.voices.indexOf(voice);
    if (index < 0 || index >= this.voices.length) throw new Error(`声 ${{voice}} がありません（ある声: ${{this.voices.join(", ")}}）`);
    return this.synthesizer.synthesize(Uint32Array.from(utterance.ids), Uint32Array.from(utterance.stress), index, speed, 0, 1, 0,
                                       new Float32Array(0), new Float32Array(0));
  }}
  speak(text, options = {{}}) {{
    const chunks = [];
    const phonemes = [];
    for (const sentence of sentences(finished(text))) {{
      for (const utterance of this.utterances(sentence)) {{
        chunks.push(this.synthesize(utterance, options));
        phonemes.push({{ sentence, text: utterance.text }});
      }}
    }}
    if (!chunks.length) throw new Error("chibi-ttsは日本語の文だけ読み上げられます");
    const audio = new Float32Array(chunks.reduce((sum, c) => sum + c.length, 0));
    let offset = 0;
    for (const chunk of chunks) {{
      audio.set(chunk, offset);
      offset += chunk.length;
    }}
    let loudest = 0;
    for (const v of audio) loudest = Math.max(loudest, Math.abs(v));
    if (loudest > PEAK) for (let i = 0; i < audio.length; i++) audio[i] *= PEAK / loudest;
    return {{ audio, sampleRate: this.sampleRate, phonemes }};
  }}
}}

/* ---------- wasm-bindgen モジュール（.wasm は base64 埋め込み） ---------- */
function makeTtsModule() {{
{tts_glue}}}
function makeYomiModule() {{
{yomi_glue}}}
const TTS_WASM_B64 =
`{tts_wasm}`;
const YOMI_WASM_B64 =
`{yomi_wasm}`;
function decodeB64(b64) {{
  const bin = atob(b64.replace(/\\s+/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}}

/* ---------- モデル取得（元スペースと同じ固定リビジョン） ---------- */
const TTS_MODEL_URL =
  "https://huggingface.co/simulacra-inc/chibi-tts/resolve/dbf18c4be44f3f77beb3187d861aacb60336462f/chibi-runtime/chibi-tts-int4.gguf";
const YOMI_MODEL_URL =
  "https://huggingface.co/simulacra-inc/chibi-yomi/resolve/d76d99c3c193db5bdd3086cb1723e80fb70749fd/chibi-runtime/chibi-yomi-int4.gguf";
const YOMI_WORDS_URL =
  "https://huggingface.co/simulacra-inc/chibi-yomi/resolve/d76d99c3c193db5bdd3086cb1723e80fb70749fd/words.tsv";

async function fetchCached(url) {{
  let cache = null;
  try {{
    if (typeof caches !== "undefined") cache = await caches.open("chibi-tts-models");
  }} catch {{ /* キャッシュが使えない環境では毎回取得する */ }}
  const hit = cache ? await cache.match(url).catch(() => null) : null;
  if (hit) return new Uint8Array(await hit.arrayBuffer());
  const res = await fetch(url);
  if (!res.ok) throw new Error(`モデルを取得できませんでした（${{res.status}}）`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (cache) {{
    try {{ await cache.put(url, new Response(bytes.slice())); }} catch {{ /* 保存できなくても読み上げは続ける */ }}
  }}
  return bytes;
}}

function placeModel(mod, bytes) {{
  const pointer = mod.reserve(bytes.length);
  new Uint8Array(mod.wasm_memory().buffer, pointer, bytes.length).set(bytes);
}}

let speakerPromise = null;
async function buildSpeaker() {{
  if (typeof WebAssembly === "undefined") throw new Error("このブラウザはWebAssemblyに対応していません");
  const ttsMod = makeTtsModule();
  const yomiMod = makeYomiModule();
  const [ttsBytes, yomiBytes, wordsBytes] = await Promise.all([
    fetchCached(TTS_MODEL_URL),
    fetchCached(YOMI_MODEL_URL),
    fetchCached(YOMI_WORDS_URL),
  ]);
  await Promise.all([
    ttsMod.default({{ module_or_path: decodeB64(TTS_WASM_B64) }}),
    yomiMod.default({{ module_or_path: decodeB64(YOMI_WASM_B64) }}),
  ]);
  placeModel(ttsMod, ttsBytes);
  placeModel(yomiMod, yomiBytes);
  const synthesizer = ttsMod.Synthesizer.from_reserved();
  const readerObj = yomiMod.Reader.from_reserved();
  if (!synthesizer || !readerObj) throw new Error("chibi-ttsを初期化できませんでした");
  readerObj.set_dictionary(new TextDecoder().decode(wordsBytes));
  return new Speaker(synthesizer, readerObj);
}}

/** Speaker を読み込む（モデル取得・初期化。失敗したら次回また試せる）。 */
function loadChibiSpeaker() {{
  if (!speakerPromise) {{
    speakerPromise = buildSpeaker();
    speakerPromise.catch(() => {{ speakerPromise = null; }});
  }}
  return speakerPromise;
}}

/** モデルを先読みする（設定でchibi-ttsを選んだときなど）。 */
function preloadChibi() {{
  return loadChibiSpeaker().then(() => undefined);
}}

/* ---------- 再生 ---------- */
let ownAudioCtx = null;
let currentSource = null;
let generation = 0;

function ensureAudioCtx(external) {{
  if (external) return external;
  if (!ownAudioCtx) {{
    const Ctor = typeof window !== "undefined" &&
      (window.AudioContext || window.webkitAudioContext);
    if (!Ctor) throw new Error("この端末では音声再生に対応していません");
    ownAudioCtx = new Ctor();
  }}
  return ownAudioCtx;
}}

/**
 * タップ直後（ユーザー操作の中）に呼んで音声再生を解錠する。
 * iPhoneでは操作から時間が経つと再生が許可されないため、
 * モデル読み込みの前に必ずこれを呼ぶ。app.js 側で操作直下に作った
 * AudioContext を渡すと、それを使う。
 */
function unlockChibiAudio(external) {{
  try {{
    void ensureAudioCtx(external).resume();
  }} catch {{
    /* 再生できない環境では speakChibi 側で理由を出す */
  }}
}}

function stopChibi() {{
  generation += 1;
  try {{
    currentSource?.stop();
  }} catch {{
    /* already stopped */
  }}
  currentSource = null;
}}

/**
 * chibi-ttsで合成して再生する。文ごとに合成→再生するので、
 * 長い文でも最初の文からすぐ声が出て、途中で止められる。
 * 再生が終わる（または止められる）と解決し、実際に再生したら true。
 * モデル取得・合成・再生に失敗したら例外を投げる（呼び出し側で
 * 端末音声へフォールバックする）。
 */
async function speakChibi(text, voice, volume, onLoading, externalCtx) {{
  const gen = ++generation;
  const ctx = ensureAudioCtx(externalCtx);
  void ctx.resume().catch(() => {{}});
  onLoading?.();
  const speaker = await loadChibiSpeaker();
  if (gen !== generation) return false;
  const parts = sentences(finished(String(text || "")));
  if (!parts.length) throw new Error("chibi-ttsは日本語の文だけ読み上げられます");
  let played = false;
  for (const part of parts) {{
    if (gen !== generation) return played;
    const {{ audio, sampleRate }} = speaker.speak(part, {{ voice }});
    if (!audio.length) continue;
    await ctx.resume();
    if (ctx.state !== "running") {{
      throw new Error("音声の再生が許可されませんでした。画面を一度タップしてからもう一度試してください");
    }}
    if (gen !== generation) return played;
    const buffer = ctx.createBuffer(1, audio.length, sampleRate);
    buffer.copyToChannel(audio, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));
    source.connect(gain).connect(ctx.destination);
    currentSource = source;
    played = true;
    await new Promise((resolve) => {{
      source.onended = () => resolve();
      source.start();
    }});
    if (currentSource === source) currentSource = null;
  }}
  return played;
}}

const api = {{ loadChibiSpeaker, preloadChibi, unlockChibiAudio, stopChibi, speakChibi }};
if (typeof window !== "undefined") window.ChibiTTS = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
}})();
'''

dest = HERE / "chibi.js"
dest.write_text(out, encoding="utf-8")
print(f"{dest}: {dest.stat().st_size} bytes")
