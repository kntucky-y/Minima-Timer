export const ALARM_SOUNDS = [
  { id: "bell", label: "Classic Bell" },
  { id: "chime", label: "Double Chime" },
  { id: "digital", label: "Digital Beep" },
  { id: "marimba", label: "Wooden Marimba" },
  { id: "rise", label: "Rising Notes" },
  { id: "sonar", label: "Sonar Ping" },
  { id: "pulse", label: "Bright Pulse" },
  { id: "birdsong", label: "Morning Birds" },
];

export const createBellSound = () => {
  let audioContext = null;

  // Browsers keep audio suspended until the page gets a click or key press.
  // Call this from one (the Start button) so the bell can play later on.
  const unlock = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state !== "running") audioContext.resume().catch(() => {});
  };

  const playTone = (frequency, delay, duration, type = "sine", volume = 0.38) => {
    const startTime = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gainNode.gain.exponentialRampToValueAtTime(0.008, startTime + duration);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  };

  const playNotes = (notes, spacing, duration, type = "sine", volume = 0.34) => {
    notes.forEach((frequency, index) => {
      playTone(frequency, index * spacing, duration, type, volume);
    });
  };

  const playSound = (soundId) => {
    unlock();
    if (!audioContext) return;

    switch (soundId) {
      case "chime":
        // A longer, two-part chime with a soft overtone for a clear finish.
        [0, 1.05].forEach((delay, index) => {
          const frequency = index === 0 ? 1046.5 : 783.99;
          playTone(frequency, delay, 0.95, "sine", 0.42);
          playTone(frequency * 2, delay, 0.62, "sine", 0.12);
        });
        break;
      case "digital":
        [880, 880, 1174.66, 880, 1396.91].forEach((frequency, index) => {
          playTone(frequency, index * 0.28, 0.19, "triangle", 0.3);
        });
        break;
      case "marimba":
        playNotes([659.25, 783.99, 987.77, 783.99, 659.25], 0.32, 0.52, "triangle", 0.3);
        break;
      case "rise":
        playNotes([523.25, 659.25, 783.99, 1046.5], 0.42, 0.68, "sine", 0.34);
        break;
      case "sonar":
        [0, 0.82, 1.64].forEach((delay, index) => {
          const frequency = index === 1 ? 880 : 1046.5;
          playTone(frequency, delay, 0.72, "sine", 0.38);
          playTone(frequency * 1.5, delay, 0.46, "sine", 0.1);
        });
        break;
      case "pulse":
        [0, 0.34, 0.68, 1.34, 1.68, 2.02].forEach((delay, index) => {
          playTone(index % 3 === 2 ? 1318.51 : 987.77, delay, 0.25, "triangle", 0.32);
        });
        break;
      case "birdsong":
        // Short paired whistles with a rounded, natural rise and fall.
        [0, 0.48, 1.2, 1.68, 2.4].forEach((delay, index) => {
          playTone(index % 2 ? 1567.98 : 1318.51, delay, 0.34, "sine", 0.3);
        });
        break;
      case "bell":
      default:
        // Three resonant strikes with a quieter harmonic to add presence.
        [0, 0.68, 1.36].forEach((delay) => {
          playTone(1760, delay, 0.58, "sine", 0.42);
          playTone(2637.02, delay, 0.38, "sine", 0.13);
        });
    }
  };

  const loopSound = (soundId) => {
    const loopDelays = {
      bell: 2800,
      chime: 2850,
      digital: 2100,
      marimba: 2550,
      rise: 2850,
      sonar: 3150,
      pulse: 3000,
      birdsong: 3500,
    };
    let timeoutId;
    let playing = true;
    const ringAgain = () => {
      if (!playing) return;
      playSound(soundId);
      timeoutId = window.setTimeout(ringAgain, loopDelays[soundId] ?? loopDelays.bell);
    };
    ringAgain();
    return () => {
      playing = false;
      window.clearTimeout(timeoutId);
    };
  };

  return { unlock, playSound, loopSound };
};
