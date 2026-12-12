import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Unit tests for plain logic in src/lib; the Base44 Vite plugin is not loaded here.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
});
