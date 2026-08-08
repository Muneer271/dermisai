// Type definitions for Three.js examples
declare module 'three/examples/jsm/postprocessing/*' {
  import * as THREE from 'three';
  
  export const EffectComposer: typeof import('three/examples/jsm/postprocessing/EffectComposer').EffectComposer;
  export const RenderPass: typeof import('three/examples/jsm/postprocessing/RenderPass').RenderPass;
  export const UnrealBloomPass: typeof import('three/examples/jsm/postprocessing/UnrealBloomPass').UnrealBloomPass;
}