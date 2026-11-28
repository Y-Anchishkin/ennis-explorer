// Read English text aloud with the phone's own voice (no internet needed on most phones).

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'en-IE') ??
    voices.find((v) => v.lang === 'en-GB') ??
    voices.find((v) => v.lang.startsWith('en'))
  );
}

export function speak(text: string, slow = false): void {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  // Remove the [[word]] marks before reading
  const clean = text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, w, shown) => shown ?? w);
  const u = new SpeechSynthesisUtterance(clean);
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-IE';
  u.rate = slow ? 0.7 : 0.9;
  speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (canSpeak) speechSynthesis.cancel();
}
