const MURF_URL = 'https://api.murf.ai/v1/speech/generate';

export const murfEnabled = () => Boolean(process.env.MURF_API_KEY && process.env.MURF_VOICE_ID);

export async function speechFromMurf(text) {
  const res = await fetch(MURF_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.MURF_API_KEY,
    },
    body: JSON.stringify({
      text,
      voiceId: process.env.MURF_VOICE_ID,
      format: 'MP3',
      sampleRate: 24000,
    }),
  });

  if (!res.ok) {
    const err = new Error(`Murf request failed with status ${res.status}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  if (!data.audioFile) {
    const err = new Error('Murf returned no audio file');
    err.status = 502;
    throw err;
  }

  const audio = await fetch(data.audioFile);
  if (!audio.ok) {
    const err = new Error('Could not download the generated audio');
    err.status = 502;
    throw err;
  }
  return Buffer.from(await audio.arrayBuffer());
}
