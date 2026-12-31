function createFireworkSound(button) {
  const key = "tet2027.fireworks";
  const Audio = window.AudioContext || window.webkitAudioContext;
  const playing = new Map();
  let context, recording, decoding, idleTimer;
  let enabled = true,
    ready = false;
  // [offset, length] in the locally embedded recording, in seconds.
  const lifts = [
    [10.16, 1.5],
    [11.66, 1.36],
    [13.02, 1.42],
    [14.44, 1.31],
  ];
  const reports = [
    [0, 1.8],
    [1.8, 1.8],
    [3.6, 2.76],
    [6.36, 3.8],
  ];
  const deep = new Set(["willow", "palm", "bouquet", "waterfall", "phoenix", "jellyfish"]);
  const crackle = new Set(["bouquet", "split", "crackle", "bamboo", "dragon"]);
  let lift = 0,
    report = 0,
    previousLaunch = -Infinity;

  try {
    enabled = localStorage.getItem(key) !== "off";
  } catch {
    /* The toggle still works without browser storage. */
  }
  if (!Audio) {
    enabled = false;
    button.disabled = true;
  }

  // A browser waiting for a gesture is silent even if sound is preferred.
  function isOn() {
    return enabled && (!context || context.state === "running");
  }

  function render() {
    button.setAttribute("aria-pressed", String(isOn()));
    button.title = button.disabled
      ? translate("Sound unavailable", "Không có âm thanh")
      : isOn()
        ? translate("Mute fireworks", "Tắt tiếng pháo bông")
        : translate("Unmute fireworks", "Bật tiếng pháo bông");
  }
  language.onChange(render);

  function silence() {
    for (const [source, gain] of playing) {
      const now = context.currentTime;
      gain.gain.setTargetAtTime(0, now, 0.005);
      source.stop(now + 0.025);
    }
    playing.clear();
  }

  function pauseOutput() {
    silence();
    clearTimeout(idleTimer);
    if (!context || context.state !== "running") return;
    // Let the gain ramp and scheduled stops finish before pausing the device.
    idleTimer = setTimeout(() => {
      if (ready && (!enabled || document.hidden)) context?.suspend().catch(() => {});
    }, 60);
  }

  // A still finale has no launch or burst cues to play.
  function stop() {
    ready = false;
    clearTimeout(idleTimer);
    silence();
    button.hidden = true;
    recording = null;
    context?.close().catch(() => {});
  }

  function play([offset, length], level, rate, x, endX = x, delay = 0, duration = length / rate) {
    if (!enabled || !recording || document.hidden || context?.state !== "running") return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const when = context.currentTime + delay;
    source.buffer = recording;
    source.playbackRate.value = rate;
    gain.gain.value = level * (document.querySelector("dialog[open]") ? 0.48 : 1);
    // Short flights lose their hiss gradually instead of pitching it up.
    if (duration < length / rate) {
      gain.gain.setValueAtTime(gain.gain.value, when + Math.max(0, duration - 0.24));
      gain.gain.linearRampToValueAtTime(0, when + duration);
    }
    source.connect(gain);
    if (context.createStereoPanner) {
      const pan = context.createStereoPanner();
      pan.pan.setValueAtTime((x - 0.5) * 1.55, when);
      pan.pan.linearRampToValueAtTime((endX - 0.5) * 1.55, when + duration);
      gain.connect(pan).connect(context.destination);
    } else {
      gain.connect(context.destination);
    }
    playing.set(source, gain);
    source.onended = () => playing.delete(source);
    source.start(when, offset, length);
  }

  function launch(from, x, flight, size) {
    if (!enabled || !recording || context?.state !== "running" || context.currentTime - previousLaunch < 0.98) return;
    previousLaunch = context.currentTime;
    const cue = lifts[lift++ % lifts.length];
    const rate = Math.min(1.06, cue[1] / flight) * (0.94 + 0.06 * Math.random());
    play(cue, 0.42 * size, rate, from, x, 0, flight);
  }

  function burst(x, size, kind) {
    const lag = 0.065 + (1.2 - size) * 0.115 + Math.random() * 0.025;
    const rate = 1.08 - size * 0.18 + Math.random() * 0.14;
    const heavy = deep.has(kind) || (size > 0.95 && Math.random() < 0.45);
    play(reports[(heavy ? 2 : 0) + (report++ % 2)], 0.54 * size, rate, x, x, lag);
    if (crackle.has(kind)) {
      // The small breaks use just the crackling tail of the first two reports.
      play([0.09, 1.65], 0.42 * size, rate, x, x, lag + 0.57);
    }
  }

  // A classic local script also works when index.html is opened via file URLs.
  // Leave it unloaded for muted visits and the still finale.
  async function loadRecording() {
    if (typeof fireworksMP3 !== "undefined") return;
    const script = document.createElement("script");
    script.src = button.dataset.src;
    try {
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
    } finally {
      script.remove();
    }
  }

  function audioBytes(data) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function decode() {
    if (recording || decoding) return;
    decoding = true;
    try {
      await loadRecording();
      if (!ready || !enabled) return;
      const decoded = await context.decodeAudioData(audioBytes(fireworksMP3).buffer);
      if (ready) recording = decoded;
    } catch {
      enabled = false;
      render();
    } finally {
      decoding = false;
    }
  }

  // Even a silent AudioContext can wake the output device. Wait until the
  // handoff on stage, which leaves about two seconds before the first lift.
  function createContext(asyncOutput) {
    if (asyncOutput && Audio.prototype.setSinkId && "sinkId" in Audio.prototype) {
      // Opening the system output synchronously can stall the first bow.
      // Start at the recording's rate, then attach the default output.
      try {
        const audio = new Audio({ sampleRate: 48000, sinkId: { type: "none" } });
        if (audio.sinkId?.type === "none") {
          audio.setSinkId("").catch(() => {
            if (context !== audio) return;
            context = null;
            audio.close().catch(() => {});
            if (ready) prepare(false);
          });
        }
        return audio;
      } catch {
        // Some implementations expose setSinkId but lack silent sinks.
      }
    }
    return new Audio();
  }

  function prepare(asyncOutput = true) {
    ready = true;
    if (!enabled || document.hidden) return;
    clearTimeout(idleTimer);
    try {
      if (!context) {
        context = createContext(asyncOutput);
        context.addEventListener("statechange", render);
      }
      if (context.state !== "running") {
        // If autoplay is blocked, the speaker button retries on a real tap.
        render();
        context.resume().catch(render);
      }
      decode();
    } catch {
      enabled = false;
      render();
    }
  }

  button.addEventListener("click", () => {
    enabled = !isOn();
    render();
    try {
      localStorage.setItem(key, enabled ? "on" : "off");
    } catch {
      /* The preference still applies for this visit. */
    }
    if (!enabled) pauseOutput();
    else if (ready) prepare();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseOutput();
    else if (ready) prepare();
  });
  return { prepare, launch, burst, stop };
}
