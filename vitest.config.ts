import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/features/matching/**/*.ts',
        'src/features/donations/**/*.ts',
        'src/repositories/**/*.ts',
        'src/lib/utils.ts',
      ],
      exclude: ['src/**/*.d.ts', 'src/main.tsx'],
    },
  },
});
