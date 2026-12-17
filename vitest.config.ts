import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts', 'debugging/**/*.test.ts'],
    exclude: ['node_modules/**', 'dist/**', 'Replate_Week3_Submission/**', 'Replate_Week4_Submission/**', 'Replate_Week5_Submission/**'],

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

