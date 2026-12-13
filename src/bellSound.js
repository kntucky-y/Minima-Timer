export const ALARM_SOUNDS = [
  { id: "bell", label: "Classic Bell" },
  { id: "chime", label: "Double Chime" },
  { id: "digital", label: "Digital Beep" },
];

export const createBellSound = () => {
  let audioContext = null;

  // Browsers keep audio suspended until the page gets a click or key press.
  // Call this from one (the Start button) so the bell can play later on.
  const unlock = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state !== 'running') audioContext.resume().catch(() => {});
  };

  const playTone = (frequency, delay, duration, type = "sine", volume = 0.45) => {
    const startTime = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  };

  const playSound = (soundId) => {
    unlock();
    if (!audioContext) return;

    if (soundId === "chime") {
      playTone(1046.5, 0, 0.7, "sine", 0.4);
      playTone(783.99, 0.32, 0.8, "sine", 0.35);
      return;
    }

    if (soundId === "digital") {
      [880, 880, 1174.66].forEach((frequency, index) => {
        playTone(frequency, index * 0.18, 0.12, "triangle", 0.3);
      });
      return;
    }

    for (let i = 0; i < 3; i++) {
      playTone(2200, i * 0.4, 0.25, "sine", 0.6);
    }
  };

  return { unlock, playSound };
};
