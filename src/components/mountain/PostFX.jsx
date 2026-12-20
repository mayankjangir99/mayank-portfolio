/**
 * Lightweight cinematic post-processing: subtle Bloom + Vignette.
 * N8AO is omitted so laptop GPUs sustain silky 60 FPS with shadows & PBR maps.
 * ACESFilmic tone mapping lives on the renderer only.
 */
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

export default function PostFX({ enabled = true }) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.0}
        intensity={0.18}
      />
      <Vignette offset={0.32} darkness={0.32} />
    </EffectComposer>
  );
}
