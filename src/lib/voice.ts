// Novelty and old robot voices (macOS and iOS "Albert", "Bubbles", "Fred", "Grandpa"…) sound like a cartoon, and with only
// a language set some browsers pick one. Natural voices first, then the usual good ones, then any other English voice.
const ROBOTS = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;

export function coachVoice<V extends { name: string; lang: string }>(voices: V[]): V | undefined {
  const en = voices.filter((v) => /^en[-_]/i.test(v.lang) && !ROBOTS.test(v.name));
  return (
    en.find((v) => /natural|neural|premium|enhanced/i.test(v.name)) ??
    en.find((v) => /google (uk|us) english|daniel|samantha|aaron|alex\b/i.test(v.name)) ??
    en.find((v) => /^en[-_]us$/i.test(v.lang)) ??
    en[0]
  );
}
