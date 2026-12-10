// Three high-pitched "ting" sounds - Web Audio API implementation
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

  const playBellSound = () => {
    unlock();
    if (!audioContext) return;
    const now = audioContext.currentTime;

    // Play three high-pitched "ting" sounds
    for (let i = 0; i < 3; i++) {
      const delay = i * 0.4; // 400ms between each ting

      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // High-pitched frequency for clear "ting" sound
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(2200, now + delay);

      // Sharp envelope: quick attack, fast decay for crisp "ting"
      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(0.6, now + delay + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.25);

      oscillator.start(now + delay);
      oscillator.stop(now + delay + 0.25);
    }
  };

  return { unlock, playBellSound };
};
