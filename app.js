const tracks = [
  { name: "Kick", kind: "drum", id: 0, vol: 0.9, mute: false },
  { name: "Snare", kind: "drum", id: 1, vol: 0.6, mute: false },
  { name: "Hi-Hat", kind: "drum", id: 2, vol: 0.4, mute: false },
  { name: "Synth C5", kind: "note", freq: 523.25, vol: 0.4, mute: false },
  { name: "Synth E5", kind: "note", freq: 659.25, vol: 0.4, mute: false },
  { name: "Synth G5", kind: "note", freq: 783.99, vol: 0.4, mute: false }
];

const steps = 16;
const pattern = tracks.map(() => Array(steps).fill(false));
const grid = document.getElementById("grid");
const pads = [];

let ctx = null;
let timer = null;
let step = 0;
let recorder = null;
let chunks = [];

tracks.forEach((tr, t) => {
  const row = document.createElement("div");
  row.className = "track";

  const meta = document.createElement("div");
  meta.className = "meta";

  const muteBtn = document.createElement("button");
  muteBtn.textContent = "M";
  muteBtn.onclick = () => {
    tr.mute = !tr.mute;
    muteBtn.classList.toggle("active", tr.mute);
  };

  const label = document.createElement("span");
  label.textContent = tr.name;

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "1";
  slider.step = "0.05";
  slider.value = String(tr.vol);
  slider.oninput = (e) => {
    tr.vol = Number(e.target.value);
  };

  meta.append(muteBtn, label, slider);
  row.appendChild(meta);

  pads[t] = [];
  for (let s = 0; s < steps; s++) {
    const b = document.createElement("button");
    b.className = "pad";
    b.onclick = () => {
      pattern[t][s] = !pattern[t][s];
      b.classList.toggle("active", pattern[t][s]);
    };
    row.appendChild(b);
    pads[t][s] = b;
  }

  grid.appendChild(row);
});

function trigger(tr, time) {
  if (tr.mute || tr.vol === 0) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (tr.kind === "note") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(tr.freq, time);
    gain.gain.setValueAtTime(0.18 * tr.vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.24);
  } else if (tr.id === 0) {
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.9 * tr.vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.18);
  } else if (tr.id === 1) {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, time);
    gain.gain.setValueAtTime(0.35 * tr.vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.1);
  } else {
    osc.type = "square";
    osc.frequency.setValueAtTime(6000, time);
    gain.gain.setValueAtTime(0.1 * tr.vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }
}

document.getElementById("clear").onclick = () => {
  tracks.forEach((_, t) => {
    for (let s = 0; s < steps; s++) {
      pattern[t][s] = false;
      pads[t][s].classList.remove("active");
    }
  });
};

document.getElementById("toggle").onclick = (e) => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    e.target.textContent = "Play";
    return;
  }

  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  e.target.textContent = "Stop";
  const bpm = Math.max(60, Math.min(180, Number(document.getElementById("bpm").value) || 110));

  const tick = () => {
    pads.forEach((row) => row.forEach((p) => p.classList.remove("playing")));
    tracks.forEach((tr, t) => {
      pads[t][step].classList.add("playing");
      if (pattern[t][step]) trigger(tr, ctx.currentTime);
    });
    step = (step + 1) % steps;
  };

  tick();
  timer = setInterval(tick, (60 / bpm / 4) * 1000);
};

document.getElementById("rec").onclick = async (e) => {
  if (recorder && recorder.state === "recording") {
    recorder.stop();
    e.target.textContent = "Enregistrer micro";
    e.target.classList.remove("recording");
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (ev) => chunks.push(ev.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      const url = URL.createObjectURL(blob);
      document.getElementById("playback").src = url;
      const dl = document.getElementById("download");
      dl.href = url;
      dl.style.display = "inline";
      stream.getTracks().forEach((t) => t.stop());
    };
    recorder.start();
    e.target.textContent = "Arrêter l'enregistrement";
    e.target.classList.add("recording");
  } catch (err) {
    alert("Impossible d'accéder au micro : vérifie les autorisations du navigateur.");
  }
};
