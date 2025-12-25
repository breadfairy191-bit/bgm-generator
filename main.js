// ==================================================
// ① ジャンル定義
// ==================================================

const genres = {
  chill: {
    tempo: 80,
    chords: [
      ["C4","E4","G4"],
      ["A3","C4","E4"],
      ["F3","A3","C4"],
      ["G3","B3","D4"]
    ]
  },
  dark: {
    tempo: 70,
    chords: [
      ["A3","C4","E4"],
      ["F3","Ab3","C4"],
      ["D3","F3","A3"],
      ["E3","G3","B3"]
    ]
  },
  hop: {
    tempo: 95,
    chords: [
      ["D4","F4","A4"],
      ["G3","Bb3","D4"],
      ["A3","C4","E4"],
      ["G3","Bb3","D4"]
    ]
  },
  ambient: {
    tempo: 60,
    chords: [
      ["C4","G4","D5"],
      ["A3","E4","B4"]
    ]
  }
};

let currentGenre = "chill";
let currentChords = genres.chill.chords;
let chordIndex = 0;

// ==================================================
// ② テンポ
// ==================================================

let tempo = genres[currentGenre].tempo;
Tone.Transport.bpm.value = tempo;
document.getElementById("tempoValue").textContent = tempo;

// ==================================================
// ③ Gain
// ==================================================

const melodyGain = new Tone.Gain(Tone.dbToGain(-12)).toDestination();
const bassGain   = new Tone.Gain(Tone.dbToGain(-14)).toDestination();
const kickGain   = new Tone.Gain(Tone.dbToGain(-16)).toDestination();
const snareGain  = new Tone.Gain(Tone.dbToGain(-18)).toDestination();
const hatGain    = new Tone.Gain(Tone.dbToGain(-24)).toDestination();

// ==================================================
// ④ 音源ファクトリ（ここが肝）
// ==================================================

function createMelody(type) {
  if (type === "fm") return new Tone.FMSynth().connect(melodyGain);
  if (type === "am") return new Tone.AMSynth().connect(melodyGain);
  return new Tone.Synth({ oscillator:{type:"sine"} }).connect(melodyGain);
}

function createBass(type) {
  if (type === "fm") return new Tone.FMSynth().connect(bassGain);
  return new Tone.MonoSynth({
    oscillator:{type:"sawtooth"},
    filter:{type:"lowpass", rolloff:-24},
    envelope:{attack:0.01, decay:0.3, sustain:0.6, release:0.8}
  }).connect(bassGain);
}

let melodySynth = createMelody("sine");
let bassSynth   = createBass("mono");

// ドラム
const kick  = new Tone.MembraneSynth().connect(kickGain);
const snare = new Tone.NoiseSynth({ envelope:{decay:0.2} }).connect(snareGain);
const hat   = new Tone.NoiseSynth({ envelope:{decay:0.05} }).connect(hatGain);

// ==================================================
// ⑤ Loop
// ==================================================

let melodyLoop, bassLoop, kickLoop, snareLoop, hatLoop;

// ==================================================
// ⑥ 再生 / 停止
// ==================================================

document.getElementById("play").onclick = async () => {
  await Tone.start();

  if (!melodyLoop) {

    melodyLoop = new Tone.Loop(time => {
      const chord = currentChords[chordIndex];
      const note = chord[Math.floor(Math.random()*chord.length)];
      melodySynth.triggerAttackRelease(note,"2n",time);
    }, "2n");

    bassLoop = new Tone.Loop(time => {
      const root = currentChords[chordIndex][0].replace("4","2").replace("3","2");
      bassSynth.triggerAttackRelease(root,"1n",time);
      chordIndex = (chordIndex+1)%currentChords.length;
    }, "1n");

    kickLoop = new Tone.Loop(t => kick.triggerAttackRelease("C1","8n",t),"1n");
    snareLoop = new Tone.Loop(t => snare.triggerAttackRelease("16n",t),"2n");
    hatLoop = new Tone.Loop(t => {
      if(Math.random()>0.3) hat.triggerAttackRelease("32n",t);
    },"16n");

    melodyLoop.start(0);
    bassLoop.start(0);
    kickLoop.start(0);
    snareLoop.start("2n");
    hatLoop.start(0);

    Tone.Transport.start();
  }
};

document.getElementById("stop").onclick = () => {
  [melodyLoop,bassLoop,kickLoop,snareLoop,hatLoop].forEach(l=>{
    if(l){ l.stop(); l.dispose(); }
  });
  melodyLoop=bassLoop=kickLoop=snareLoop=hatLoop=null;
  Tone.Transport.stop();
};

// ==================================================
// ⑦ UI操作
// ==================================================

// ジャンル
document.querySelectorAll(".genre").forEach(btn=>{
  btn.onclick=()=>{
    currentGenre=btn.dataset.genre;
    currentChords=genres[currentGenre].chords;
    tempo=genres[currentGenre].tempo;
    Tone.Transport.bpm.value=tempo;
    document.getElementById("tempoValue").textContent=tempo;
    document.getElementById("currentGenre").textContent=currentGenre;
    chordIndex=0;
  };
});

// テンポ
tempoUp.onclick=()=>{ tempo+=5; Tone.Transport.bpm.rampTo(tempo,0.1); tempoValue.textContent=tempo; };
tempoDown.onclick=()=>{ tempo=Math.max(40,tempo-5); Tone.Transport.bpm.rampTo(tempo,0.1); tempoValue.textContent=tempo; };

// 音源切替
melodySound.onchange=e=>{
  melodySynth.dispose();
  melodySynth=createMelody(e.target.value);
};

bassSound.onchange=e=>{
  bassSynth.dispose();
  bassSynth=createBass(e.target.value);
};

// 音量
const volumeMap={melodyVolume:melodyGain,bassVolume:bassGain,kickVolume:kickGain,snareVolume:snareGain,hatVolume:hatGain};
Object.keys(volumeMap).forEach(id=>{
  document.getElementById(id).oninput=e=>{
    volumeMap[id].gain.value=Tone.dbToGain(e.target.value);
  };
});
