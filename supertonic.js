/* ------------------------------------------------------------------ */
/* Supertonic-3 음성 엔진 — 오픈소스 한국어 TTS를 브라우저에서 직접 돌린다.
   모델: Supertone/supertonic-3 (OpenRAIL-M, 한국어 포함 31개 언어, 약 99M).
   공식 fp32 자산은 약 398MB라 휴대폰에 무거워, 같은 입출력의 int8 양자화본
   (csukuangfj2/sherpa-onnx-supertonic-3-tts-int8, 합계 약 145MB)을 쓴다.
   추론 코드는 공식 web 예제(helper.js, MIT)의 파이프라인을 옮겨 왔다:
   duration_predictor → text_encoder → vector_estimator(8 step) → vocoder.
   모델 파일은 첫 사용 때 내려받아 Cache Storage에 보관하고, 실패하면
   호출 쪽에서 브라우저 내장 음성으로 폴백한다. 서버로 텍스트를 보내지 않는다.
   (도담 대시보드 client/src/supertonic.ts의 순수 JS 이식본) */
/* ------------------------------------------------------------------ */
(function () {
  "use strict";

  var SUPERTONIC_VOICES = [
    { id: "F1", label: "여성 음성 1" },
    { id: "F2", label: "여성 음성 2" },
    { id: "F3", label: "여성 음성 3" },
    { id: "F4", label: "여성 음성 4" },
    { id: "F5", label: "여성 음성 5" },
    { id: "M1", label: "남성 음성 1" },
    { id: "M2", label: "남성 음성 2" },
    { id: "M3", label: "남성 음성 3" },
    { id: "M4", label: "남성 음성 4" },
    { id: "M5", label: "남성 음성 5" },
  ];

  var INT8_BASE =
    "https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/main";
  var OFFICIAL_BASE =
    "https://huggingface.co/Supertone/supertonic-3/resolve/main";

  /* bytes는 2026-12-16 실측 Content-Length. 진행률·용량 표시에 쓴다. */
  var MODEL_FILES = [
    { name: "duration_predictor", url: INT8_BASE + "/duration_predictor.int8.onnx", bytes: 3700147 },
    { name: "text_encoder", url: INT8_BASE + "/text_encoder.int8.onnx", bytes: 36416150 },
    { name: "vector_estimator", url: INT8_BASE + "/vector_estimator.int8.onnx", bytes: 78400833 },
    { name: "vocoder", url: INT8_BASE + "/vocoder.int8.onnx", bytes: 25991073 },
    { name: "tts.json", url: OFFICIAL_BASE + "/onnx/tts.json", bytes: 8253 },
    { name: "unicode_indexer.json", url: OFFICIAL_BASE + "/onnx/unicode_indexer.json", bytes: 277676 },
  ];

  var SUPERTONIC_TOTAL_BYTES = MODEL_FILES.reduce(function (sum, file) {
    return sum + file.bytes;
  }, 0);
  var SUPERTONIC_TOTAL_MB = Math.round(SUPERTONIC_TOTAL_BYTES / 1000000);

  var CACHE_NAME = "dodam-supertonic-v1";
  /* 스텝을 줄이면 합성이 그만큼 빨라진다. 휴대폰 단일 스레드 WASM에서는
     8스텝 합성이 실시간보다 몇 배 느려 첫 소리까지 오래 걸리므로 5스텝으로
     낮춰 속도와 자연스러움의 균형을 맞춘다. */
  var TOTAL_STEP = 5;

  var enginePromise = null;
  var voiceStyleCache = new Map();

  async function openCache() {
    try {
      if (!("caches" in globalThis)) return null;
      return await globalThis.caches.open(CACHE_NAME);
    } catch (e) {
      return null;
    }
  }

  /* 모델이 이미 기기에 받아져 있는지 — 동의 안내를 건너뛸지 판단한다. */
  async function supertonicCached() {
    var cache = await openCache();
    if (!cache) return enginePromise !== null;
    for (var i = 0; i < MODEL_FILES.length; i++) {
      var hit = await cache.match(MODEL_FILES[i].url);
      if (!hit) return false;
    }
    return true;
  }

  async function fetchWithProgress(file, cache, onBytes) {
    if (cache) {
      var hit = await cache.match(file.url);
      if (hit) {
        var cachedBuffer = await hit.arrayBuffer();
        onBytes(cachedBuffer.byteLength, true);
        return cachedBuffer;
      }
    }
    var response = await fetch(file.url);
    if (!response.ok || !response.body) {
      throw new Error("모델 다운로드 실패 (" + file.name + ", HTTP " + response.status + ")");
    }
    var reader = response.body.getReader();
    var chunks = [];
    var loaded = 0;
    for (;;) {
      var result = await reader.read();
      if (result.done) break;
      if (result.value) {
        chunks.push(result.value);
        loaded += result.value.byteLength;
        onBytes(loaded, false);
      }
    }
    var buffer = new Uint8Array(loaded);
    var offset = 0;
    for (var j = 0; j < chunks.length; j++) {
      buffer.set(chunks[j], offset);
      offset += chunks[j].byteLength;
    }
    if (cache) {
      try {
        await cache.put(
          file.url,
          new Response(buffer.slice(), {
            headers: { "Content-Type": "application/octet-stream" },
          })
        );
      } catch (e) {
        /* 저장 공간이 부족하면 이번 실행에서만 쓰고 다음에 다시 받는다 */
      }
    }
    return buffer.buffer;
  }

  async function loadEngine(onProgress) {
    /* onnxruntime-web은 CDN에서 런타임에 불러온다. */
    var ortUrl =
      "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.all.min.mjs";
    var ort = await import(ortUrl);
    ort.env.wasm.wasmPaths =
      "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/";
    /* GitHub Pages는 COOP/COEP 헤더를 줄 수 없어 SharedArrayBuffer가
       막혀 있고, 멀티스레드 워커 기동이 환경에 따라 멈출 수 있어
       1로 고정한다. 대신 호출 쪽 타임아웃+브라우저 음성 폴백으로
       소리가 반드시 나게 보장한다. */
    ort.env.wasm.numThreads = 1;

    var cache = await openCache();
    var buffers = new Map();
    var loadedBefore = 0;
    for (var i = 0; i < MODEL_FILES.length; i++) {
      var file = MODEL_FILES[i];
      var before = loadedBefore;
      var buffer = await fetchWithProgress(file, cache, function (loaded, fromCache) {
        if (onProgress) {
          onProgress({
            phase: "download",
            loadedBytes: before + Math.min(loaded, file.bytes),
            totalBytes: SUPERTONIC_TOTAL_BYTES,
            fromCache: fromCache,
          });
        }
      });
      buffers.set(file.name, buffer);
      loadedBefore += file.bytes;
    }
    if (onProgress) {
      onProgress({
        phase: "prepare",
        loadedBytes: SUPERTONIC_TOTAL_BYTES,
        totalBytes: SUPERTONIC_TOTAL_BYTES,
        fromCache: false,
      });
    }

    var cfg = JSON.parse(new TextDecoder().decode(buffers.get("tts.json")));
    var indexer = JSON.parse(
      new TextDecoder().decode(buffers.get("unicode_indexer.json"))
    );

    /* WebGPU가 되면 우선 쓴다(휴대폰에서 실시간 합성이 가능한 유일한 경로).
     Android에서 WebGPU 세션 생성이 멈추거나 양자화 연산이 안 맞으면
     호출 쪽 타임아웃이 브라우저 음성으로 폴백시키고, 세션 생성 자체가
     거부되면 아래 WASM으로 다시 연다. */
    var providerSets =
      "gpu" in navigator ? [["webgpu", "wasm"], ["wasm"]] : [["wasm"]];
    var lastError = null;
    for (var p = 0; p < providerSets.length; p++) {
      var providers = providerSets[p];
      try {
        var options = {
          executionProviders: providers,
          graphOptimizationLevel: "all",
        };
        var create = function (name) {
          var buf = buffers.get(name);
          if (!buf) throw new Error("모델 파일이 없어요: " + name);
          return ort.InferenceSession.create(new Uint8Array(buf), options);
        };
        var sessions = await Promise.all([
          create("duration_predictor"),
          create("text_encoder"),
          create("vector_estimator"),
          create("vocoder"),
        ]);
        return {
          ort: ort,
          cfg: cfg,
          indexer: indexer,
          dp: sessions[0],
          textEnc: sessions[1],
          vectorEst: sessions[2],
          vocoder: sessions[3],
          sampleRate: cfg.ae.sample_rate,
          provider: providers[0] || "wasm",
        };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Supertonic 엔진을 열지 못했어요.");
  }

  var progressListeners = new Set();
  function ensureSupertonic(onProgress) {
    if (onProgress) progressListeners.add(onProgress);
    if (!enginePromise) {
      enginePromise = loadEngine(function (progress) {
        progressListeners.forEach(function (listener) {
          try { listener(progress); } catch (e) {}
        });
      }).catch(function (error) {
        enginePromise = null;
        throw error;
      });
    }
    return enginePromise.finally(function () {
      if (onProgress) progressListeners.delete(onProgress);
    });
  }

  async function loadVoiceStyle(engine, voiceId) {
    var cached = voiceStyleCache.get(voiceId);
    if (cached) return cached;
    var url = OFFICIAL_BASE + "/voice_styles/" + voiceId + ".json";
    var cache = await openCache();
    var data = null;
    if (cache) {
      var hit = await cache.match(url);
      if (hit) data = await hit.json();
    }
    if (!data) {
      var response = await fetch(url);
      if (!response.ok) throw new Error("음성 스타일 다운로드 실패 (" + voiceId + ")");
      if (cache) {
        try {
          await cache.put(url, response.clone());
        } catch (e) {
          /* 캐시 실패는 무시 */
        }
      }
      data = await response.json();
    }
    if (!data) throw new Error("음성 스타일을 읽지 못했어요 (" + voiceId + ")");
    var style = {
      ttl: new engine.ort.Tensor(
        "float32",
        new Float32Array(data.style_ttl.data.flat(2)),
        data.style_ttl.dims
      ),
      dp: new engine.ort.Tensor(
        "float32",
        new Float32Array(data.style_dp.data.flat(2)),
        data.style_dp.dims
      ),
    };
    voiceStyleCache.set(voiceId, style);
    return style;
  }

  /* 공식 helper.js의 전처리와 같다: NFKD 정규화 뒤 <ko> 태그로 감싼다. */
  function preprocessKorean(text) {
    var processed = text.normalize("NFKD");
    processed = processed.replace(
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu,
      ""
    );
    var replacements = {
      "–": "-",
      "‑": "-",
      "—": "-",
      _: " ",
      "“": '"',
      "”": '"',
      "‘": "'",
      "’": "'",
      "[": " ",
      "]": " ",
      "|": " ",
      "/": " ",
      "#": " ",
      "→": " ",
      "←": " ",
    };
    Object.keys(replacements).forEach(function (from) {
      processed = processed.split(from).join(replacements[from]);
    });
    processed = processed
      .replace(/ ,/g, ",")
      .replace(/ \./g, ".")
      .replace(/ !/g, "!")
      .replace(/ \?/g, "?")
      .replace(/ ;/g, ";")
      .replace(/ :/g, ":")
      .replace(/\s+/g, " ")
      .trim();
    if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(processed)) processed += ".";
    return "<ko>" + processed + "</ko>";
  }

  function gaussian() {
    var u1 = Math.max(0.0001, Math.random());
    var u2 = Math.random();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  /* 한 조각(최대 약 110자)을 합성해 44.1kHz 모노 파형을 돌려준다. */
  async function synthesizeInternal(text, voiceId, speed) {
    var engine = await ensureSupertonic();
    var ort = engine.ort;
    var style = await loadVoiceStyle(engine, voiceId);

    var processed = preprocessKorean(text);
    var ids = [];
    for (var i = 0; i < processed.length; i++) {
      var codePoint = processed.codePointAt(i) || 0;
      ids.push(
        codePoint < engine.indexer.length
          ? engine.indexer[codePoint] != null
            ? engine.indexer[codePoint]
            : -1
          : -1
      );
    }
    var textIds = new ort.Tensor(
      "int64",
      BigInt64Array.from(ids, function (id) {
        return BigInt(id);
      }),
      [1, ids.length]
    );
    var textMask = new ort.Tensor(
      "float32",
      new Float32Array(ids.length).fill(1),
      [1, 1, ids.length]
    );

    var dpOut = await engine.dp.run({
      text_ids: textIds,
      style_dp: style.dp,
      text_mask: textMask,
    });
    var durationData = dpOut["duration"] && dpOut["duration"].data;
    var duration = ((durationData && durationData[0]) || 0) / Math.max(0.5, speed);
    if (!duration || !isFinite(duration)) {
      throw new Error("음성 길이를 예측하지 못했어요.");
    }

    var encOut = await engine.textEnc.run({
      text_ids: textIds,
      style_ttl: style.ttl,
      text_mask: textMask,
    });
    var textEmb = encOut["text_emb"];
    if (!textEmb) throw new Error("텍스트 인코딩에 실패했어요.");

    var chunkSize =
      engine.cfg.ae.base_chunk_size * engine.cfg.ttl.chunk_compress_factor;
    var latentDim =
      engine.cfg.ttl.latent_dim * engine.cfg.ttl.chunk_compress_factor;
    var latentLen = Math.ceil((duration * engine.sampleRate) / chunkSize);
    var xt = new Float32Array(latentDim * latentLen);
    for (var k = 0; k < xt.length; k++) xt[k] = gaussian();
    var latentMask = new ort.Tensor(
      "float32",
      new Float32Array(latentLen).fill(1),
      [1, 1, latentLen]
    );
    var totalStep = new ort.Tensor("float32", new Float32Array([TOTAL_STEP]), [1]);

    for (var step = 0; step < TOTAL_STEP; step++) {
      var out = await engine.vectorEst.run({
        noisy_latent: new ort.Tensor("float32", xt, [1, latentDim, latentLen]),
        text_emb: textEmb,
        style_ttl: style.ttl,
        latent_mask: latentMask,
        text_mask: textMask,
        current_step: new ort.Tensor("float32", new Float32Array([step]), [1]),
        total_step: totalStep,
      });
      var denoised = out["denoised_latent"] && out["denoised_latent"].data;
      if (!denoised) throw new Error("음성 합성에 실패했어요.");
      xt = new Float32Array(denoised);
    }

    var vocOut = await engine.vocoder.run({
      latent: new ort.Tensor("float32", xt, [1, latentDim, latentLen]),
    });
    var wav = vocOut["wav_tts"] && vocOut["wav_tts"].data;
    if (!wav || wav.length === 0) throw new Error("음성 파형을 만들지 못했어요.");
    return { wav: new Float32Array(wav), sampleRate: engine.sampleRate };
  }

  var synthChain = Promise.resolve();
  function synthesizeSupertonic(text, voiceId, speed) {
    var run = synthChain.then(function () {
      return synthesizeInternal(text, voiceId, speed);
    });
    synthChain = run.catch(function () {});
    return run;
  }

  /* 파형을 WAV Blob으로 — audio 요소로 재생·일시정지·속도 조절을 한다. */
  function wavBlob(wav, sampleRate) {
    var buffer = new ArrayBuffer(44 + wav.length * 2);
    var view = new DataView(buffer);
    var writeString = function (offset, value) {
      for (var i = 0; i < value.length; i++)
        view.setUint8(offset + i, value.charCodeAt(i));
    };
    writeString(0, "RIFF");
    view.setUint32(4, 36 + wav.length * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, wav.length * 2, true);
    for (var i = 0; i < wav.length; i++) {
      var clamped = Math.max(-1, Math.min(1, wav[i] || 0));
      view.setInt16(44 + i * 2, Math.floor(clamped * 32767), true);
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  /* -------------------------------------------------------------- */
  /* 합성은 Web Worker에서 돌린다. 메인 스레드에서 WASM 추론을 돌리면
     합성 내내 화면이 얼어 스크롤·탭·정지 버튼이 먹지 않는다.
     이 파일 자체가 워커 스크립트이기도 하다(dual-mode): 워커로 뜨면
     메시지 핸들러만 등록하고, 메인에서는 워커를 만들어 RPC로 부른다.
     워커 생성/기동이 실패하면 기존 메인 스레드 경로로 폴백한다. */
  var IS_WORKER =
    typeof window === "undefined" &&
    typeof self !== "undefined" &&
    typeof self.postMessage === "function";

  if (IS_WORKER) {
    self.onmessage = function (event) {
      var msg = event.data || {};
      var id = msg.id;
      var reply = function (payload, transfer) {
        payload.id = id;
        self.postMessage(payload, transfer || []);
      };
      if (msg.type === "ensure") {
        ensureSupertonic(function (progress) {
          reply({ type: "progress", progress: progress });
        }).then(
          function () { reply({ type: "result", ok: true }); },
          function (error) {
            reply({ type: "result", ok: false, error: String((error && error.message) || error) });
          }
        );
      } else if (msg.type === "synthesize") {
        synthesizeSupertonic(msg.text, msg.voiceId, msg.speed).then(
          function (result) {
            var wav = result.wav;
            reply(
              { type: "result", ok: true, wav: wav.buffer, sampleRate: result.sampleRate },
              [wav.buffer]
            );
          },
          function (error) {
            reply({ type: "result", ok: false, error: String((error && error.message) || error) });
          }
        );
      }
    };
    return;
  }

  var scriptUrl =
    (document.currentScript && document.currentScript.src) || "supertonic.js";
  var worker = null;
  var workerBroken = false;
  var workerResponded = false;
  var rpcSeq = 0;
  var rpcPending = new Map();

  function getWorker() {
    if (workerBroken || typeof Worker === "undefined") return null;
    if (worker) return worker;
    try {
      worker = new Worker(scriptUrl, { type: "module" });
    } catch (e) {
      workerBroken = true;
      return null;
    }
    worker.onmessage = function (event) {
      workerResponded = true;
      var msg = event.data || {};
      var pending = rpcPending.get(msg.id);
      if (!pending) return;
      if (msg.type === "progress") {
        if (pending.onProgress) {
          try { pending.onProgress(msg.progress); } catch (e) {}
        }
        return;
      }
      rpcPending.delete(msg.id);
      if (msg.ok) pending.resolve(msg);
      else pending.reject(new Error(msg.error || "Supertonic 워커 오류"));
    };
    worker.onerror = function () {
      /* 워커가 한 번도 응답하지 못하고 죽으면 기동 실패로 보고
         메인 스레드 경로로 폴백한다. 응답한 뒤의 오류는 호출 쪽
         타임아웃/브라우저 음성 폴백이 처리한다. */
      var wasResponded = workerResponded;
      try { worker.terminate(); } catch (e) {}
      worker = null;
      if (!wasResponded) workerBroken = true;
      rpcPending.forEach(function (pending) {
        pending.reject(new Error("worker-start-failed"));
      });
      rpcPending.clear();
    };
    return worker;
  }

  function workerCall(type, payload, onProgress) {
    var w = getWorker();
    if (!w) return Promise.reject(new Error("worker-unavailable"));
    return new Promise(function (resolve, reject) {
      var id = ++rpcSeq;
      rpcPending.set(id, { resolve: resolve, reject: reject, onProgress: onProgress });
      var msg = { id: id, type: type };
      Object.keys(payload || {}).forEach(function (key) { msg[key] = payload[key]; });
      try {
        w.postMessage(msg);
      } catch (e) {
        rpcPending.delete(id);
        reject(e);
      }
    });
  }

  function isWorkerStartFailure(error) {
    return /worker-(unavailable|start-failed)/.test(String((error && error.message) || ""));
  }

  function ensureViaWorker(onProgress) {
    return workerCall("ensure", {}, onProgress).then(
      function () { return undefined; },
      function (error) {
        if (isWorkerStartFailure(error)) return ensureSupertonic(onProgress);
        throw error;
      }
    );
  }

  function synthesizeViaWorker(text, voiceId, speed) {
    return workerCall("synthesize", { text: text, voiceId: voiceId, speed: speed }).then(
      function (msg) {
        return { wav: new Float32Array(msg.wav), sampleRate: msg.sampleRate };
      },
      function (error) {
        if (isWorkerStartFailure(error)) return synthesizeSupertonic(text, voiceId, speed);
        throw error;
      }
    );
  }

  window.Supertonic = {
    voices: SUPERTONIC_VOICES,
    totalBytes: SUPERTONIC_TOTAL_BYTES,
    totalMB: SUPERTONIC_TOTAL_MB,
    cached: supertonicCached,
    ensure: ensureViaWorker,
    synthesize: synthesizeViaWorker,
    wavBlob: wavBlob,
  };
})();
