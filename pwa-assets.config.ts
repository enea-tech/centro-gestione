import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Genera le icone PNG (Home dell'iPhone compresa) da public/logo.svg: `npm run icone`.
export default defineConfig({
  preset: minimal2023Preset,
  images: ['public/logo.svg'],
});
