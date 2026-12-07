import { wav } from './wav.js';
export function preparePlayback(player) {
    const silence = URL.createObjectURL(wav(new Float32Array(240), 24000));
    player.src = silence;
    void player.play().then(()=>{
        if (player.src === silence) player.pause();
    }).catch(()=>{}).finally(()=>URL.revokeObjectURL(silence));
}
export async function playResult(player) {
    try {
        await player.play();
        return true;
    } catch  {
        return false;
    }
}
