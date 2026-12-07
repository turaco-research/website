export async function synthesize(model, voice, text, seed) {
  const chunks = []
  const sampleRate = model.sample_rate()
  let samples = 0
  model.start_generation(voice, text, 0.7, BigInt(seed))
  try {
    while (model.next_chunk() !== undefined) {
      let frame = await model.generation_step()
      while (frame) {
        if (!frame.every(Number.isFinite)) throw new Error('The model produced invalid audio. Please retry.')
        samples += frame.length
        if (samples > sampleRate * 90) throw new Error('The output exceeded 90 seconds. Try a shorter sentence.')
        chunks.push(frame)
        frame = await model.generation_step()
      }
    }
  } catch (error) {
    model.stop_generation()
    throw error
  }
  if (!samples) throw new Error('No audio was generated. Try another sentence.')
  const pcm = new Float32Array(samples)
  let offset = 0
  for (const chunk of chunks) {
    pcm.set(chunk, offset)
    offset += chunk.length
  }
  return { pcm, sampleRate }
}
