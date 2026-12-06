const tune = [
  [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
  [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1],
  [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 2.75],
];

const accompaniment = [
  [1, 48, 55], [4, 47, 55], [7, 50, 55], [10, 48, 55],
  [13, 48, 55], [16, 53, 57], [19, 53, 57], [22, 48, 55],
];

const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

export function createCardAudio() {
  let context;
  let master;
  let pendingResume;
  let muted = false;
  let motor;
  let song;
  let throttle;

  function unlock() {
    if (!context) {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) return;

      try {
        context = new Audio();
        master = context.createGain();
        master.gain.value = muted ? 0 : .64;
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.ratio.value = 4;
        master.connect(limiter).connect(context.destination);
      } catch {
        context = undefined;
        master = undefined;
        return;
      }
    }

    if (context.state === 'running') return;

    try {
      const resumed = context.resume();
      const attempt = Promise.resolve(resumed).catch(() => {}).finally(() => {
        if (pendingResume === attempt) pendingResume = undefined;
      });
      pendingResume = attempt;
      return attempt;
    } catch {
      pendingResume = undefined;
    }
  }

  function whenReady(play) {
    if (context?.state === 'running') {
      play();
    } else if (pendingResume) {
      pendingResume.then(() => {
        if (context?.state === 'running') play();
      });
    }
  }

  function bus() {
    const output = context.createGain();
    output.connect(master);
    return { output, voices: new Set() };
  }

  function voice(channel, type, decay = null) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.connect(decay ?? channel.output);
    if (decay) decay.connect(channel.output);
    channel.voices.add(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      if (decay) decay.disconnect();
      channel.voices.delete(oscillator);
      if (channel.voices.size === 0) channel.output.disconnect();
    };
    return oscillator;
  }

  function silence(channel, fade = .13) {
    if (!channel?.voices.size) return;
    const now = context.currentTime;
    channel.output.gain.setTargetAtTime(0, now, fade / 5);
    for (const oscillator of channel.voices) oscillator.stop(now + fade);
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master) master.gain.setTargetAtTime(muted ? 0 : .64, context.currentTime, .025);
  }

  function startThrottle() {
    whenReady(() => {
      silence(throttle, .06);
      throttle = bus();
      const start = context.currentTime + .016;
      const duration = .78;

      for (const harmonic of [
        { type: 'sine', factor: 1, peak: .105, end: duration },
        { type: 'triangle', factor: 1.99, peak: .024, end: duration * .79 },
      ]) {
        const gain = context.createGain();
        const oscillator = voice(throttle, harmonic.type, gain);
        oscillator.frequency.setValueAtTime(106 * harmonic.factor, start);
        oscillator.frequency.exponentialRampToValueAtTime(395 * harmonic.factor, start + .32);
        oscillator.frequency.exponentialRampToValueAtTime(272 * harmonic.factor, start + harmonic.end);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(harmonic.peak, start + .15);
        gain.gain.exponentialRampToValueAtTime(harmonic.peak * .56, start + .36);
        gain.gain.exponentialRampToValueAtTime(.0001, start + harmonic.end);
        oscillator.start(start);
        oscillator.stop(start + harmonic.end + .015);
      }
    });
  }

  function setMotor(speed) {
    const amount = Number.isFinite(speed) ? Math.max(0, Math.min(1, speed)) : 0;
    if (amount < .008) {
      silence(motor, .19);
      motor = undefined;
      return;
    }

    if (context?.state !== 'running') return;
    const now = context.currentTime;

    if (!motor) {
      motor = bus();
      motor.output.gain.value = 0;
      motor.speed = -1;
      motor.core = voice(motor, 'sine');
      motor.harmonic = voice(motor, 'triangle');
      motor.core.frequency.value = 95;
      motor.harmonic.frequency.value = 194;
      motor.core.start(now);
      motor.harmonic.start(now);
    }

    if (Math.abs(amount - motor.speed) < .012) return;
    motor.speed = amount;
    const pitch = 99 + amount * 127;
    motor.output.gain.setTargetAtTime(.018 * amount ** .82, now, .085);
    motor.core.frequency.setTargetAtTime(pitch, now, .085);
    motor.harmonic.frequency.setTargetAtTime(pitch * 2.023, now, .085);
  }

  function chime(channel, note, start, length, volume) {
    for (const overtone of [
      { ratio: 1, level: 1, time: 1 },
      { ratio: 2.006, level: .22, time: .53 },
      { ratio: 3.01, level: .05, time: .31 },
    ]) {
      const envelope = context.createGain();
      const oscillator = voice(channel, 'sine', envelope);
      const peak = volume * overtone.level;
      const end = start + Math.max(.12, length * overtone.time);
      oscillator.frequency.value = frequency(note) * overtone.ratio;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(peak, start + .018);
      envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, peak * .19), start + (end - start) * .55);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.start(start);
      oscillator.stop(end + .01);
    }
  }

  function playBirthday() {
    whenReady(() => {
      silence(song, .12);
      song = bus();
      const beat = .43;
      const start = context.currentTime + .045;
      let position = 0;

      for (const [note, length] of tune) {
        const sustain = length * beat * .89 + .12;
        chime(song, note, start + position * beat, sustain, .113);
        position += length;
      }

      for (const [position, bass, harmony] of accompaniment) {
        chime(song, bass, start + position * beat, 1.07, .034);
        chime(song, harmony, start + position * beat + .023, .78, .022);
      }
    });
  }

  return { unlock, startThrottle, setMotor, playBirthday, setMuted };
}
