// Soft instrumental jazz, generated live with the Web Audio API (no audio files, nothing to license):
// electric-piano comping, a walking bass, brushed drums and a sparse flute-like melody over a ii-V-I-vi loop.
const hz = note => 440*2**((note-69)/12);

const chords = [
  { name:'Dm9',   voicing:[53,57,60,64], bass:[38,45,41,43,38,41,45,44], scale:[62,64,65,69,72,74,77] },
  { name:'G13',   voicing:[53,59,64,69], bass:[43,50,47,45,43,47,50,49], scale:[62,65,67,69,71,74,77] },
  { name:'Cmaj9', voicing:[52,59,62,67], bass:[36,43,40,38,36,40,43,42], scale:[64,67,71,72,74,76,79] },
  { name:'A7alt', voicing:[55,61,64,67], bass:[45,52,49,47,45,49,52,51], scale:[61,64,67,69,73,76,79] },
];
const comping = new Set([0,3,8,11,14]);

export function createMusic() {
  const bpm = 74, beat = 60/bpm;
  let ctx, master, wet, noise, timer, origin = 0, step = 0, playing = false, ducked = false;
  const level = () => ducked ? 0 : .7;

  function setup() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 3600;
    wet = ctx.createGain(); wet.gain.value = .32;
    const room = ctx.createConvolver();
    const length = ctx.sampleRate*2.4, impulse = ctx.createBuffer(2,length,ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) data[i] = (Math.random()*2-1)*(1-i/length)**2.6;
    }
    room.buffer = impulse;
    master.connect(tone); tone.connect(ctx.destination);
    wet.connect(room); room.connect(tone);
    noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random()*2-1;
  }

  // One shaped note: oscillators -> filter -> envelope -> dry + reverb send.
  function voice(time, frequency, {type='sine', overtone=0, level=.05, attack=.01, release=1.2, cutoff=2600, send=.4, vibrato=0} = {}) {
    const envelope = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = cutoff;
    envelope.gain.setValueAtTime(0,time);
    envelope.gain.linearRampToValueAtTime(level,time+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+attack+release);
    filter.connect(envelope);
    envelope.connect(master);
    const reverbSend = ctx.createGain(); reverbSend.gain.value = send;
    envelope.connect(reverbSend); reverbSend.connect(wet);
    const oscillators = [[type,frequency,1]];
    if (overtone) oscillators.push(['sine',frequency*2.005,overtone]);
    for (const [shape,pitch,gain] of oscillators) {
      const oscillator = ctx.createOscillator();
      oscillator.type = shape; oscillator.frequency.value = pitch;
      const part = ctx.createGain(); part.gain.value = gain;
      oscillator.connect(part); part.connect(filter);
      if (vibrato) {
        const lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 5.2; depth.gain.value = pitch*vibrato;
        lfo.connect(depth); depth.connect(oscillator.frequency);
        lfo.start(time); lfo.stop(time+attack+release+.1);
      }
      oscillator.start(time); oscillator.stop(time+attack+release+.1);
    }
  }

  function brush(time, {level=.02, cutoff=6500, length=.06, send=.15} = {}) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = cutoff; filter.Q.value = .7;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(level,time);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    source.connect(filter); filter.connect(envelope); envelope.connect(master);
    const reverbSend = ctx.createGain(); reverbSend.gain.value = send;
    envelope.connect(reverbSend); reverbSend.connect(wet);
    source.start(time,Math.random()*.5); source.stop(time+length+.05);
  }

  function schedule(index, time) {
    const position = index%64, chord = chords[Math.floor(position/16)], inChord = position%16;
    const quarter = inChord/2;
    // Electric piano comping with a gentle strum.
    if (comping.has(inChord) && Math.random()>.12) {
      chord.voicing.forEach((note,i)=>voice(time+i*.012+Math.random()*.008,hz(note),{type:'triangle',overtone:.18,level:.032+Math.random()*.008,attack:.006,release:1.5,cutoff:2300}));
    }
    // Walking bass on every quarter note.
    if (Number.isInteger(quarter)) {
      voice(time,hz(chord.bass[quarter]),{type:'triangle',overtone:.25,level:.13,attack:.02,release:.62,cutoff:700,send:.12});
    }
    // Brushes: ride-like shimmer on every eighth, snare swish on 2 and 4, a soft kick on 1.
    brush(time,{level:index%2 ? .009 : .016,cutoff:7500,length:.05});
    if (inChord%8===2 || inChord%8===6) brush(time,{level:.04,cutoff:3200,length:.16,send:.25});
    if (inChord%8===0) voice(time,52,{level:.07,attack:.004,release:.22,cutoff:260,send:.05});
    // A sparse flute-like phrase now and then, in the scale of the current chord.
    if (inChord%8===0 && Math.random()<.42) {
      let at = Math.floor(Math.random()*chord.scale.length), when = time+(Math.random()<.5 ? 0 : beat*.5);
      const notes = 2+Math.floor(Math.random()*3);
      for (let n = 0; n < notes; n++) {
        const length = beat*(.45+Math.random()*.7);
        voice(when,hz(chord.scale[at]+12*(Math.random()<.25 ? 0 : 0)),{type:'triangle',overtone:.1,level:.05,attack:.06,release:length+.35,cutoff:2100,send:.55,vibrato:.004});
        when += length;
        at = Math.max(0,Math.min(chord.scale.length-1,at+(Math.random()<.5 ? -1 : 1)*(1+Math.floor(Math.random()*2))));
      }
    }
  }

  const swing = beat*.12;
  const timeOf = index => origin+index*beat/2+(index%2 ? swing : 0);
  function pump() {
    while (timeOf(step) < ctx.currentTime+.3) { schedule(step,timeOf(step)); step++; }
  }

  document.addEventListener('visibilitychange',()=>{
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  return {
    get playing() { return playing; },
    async start() {
      if (playing) return;
      if (!ctx) setup();
      await ctx.resume();
      playing = true;
      step = 0;
      origin = ctx.currentTime+.15;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value,ctx.currentTime);
      master.gain.linearRampToValueAtTime(level(),ctx.currentTime+2.5);
      clearInterval(timer);
      timer = setInterval(pump,90);
      pump();
    },
    // Fade the ambient jazz out while a member's own theme song plays, and back in afterwards.
    duck(on) {
      ducked = on;
      if (!playing) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value,ctx.currentTime);
      master.gain.linearRampToValueAtTime(level(),ctx.currentTime+(on ? 1 : 2.5));
    },
    stop() {
      if (!playing) return;
      playing = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value,ctx.currentTime);
      master.gain.linearRampToValueAtTime(0,ctx.currentTime+.7);
      setTimeout(()=>{ if (!playing) { clearInterval(timer); } },800);
    },
  };
}
