import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',
      reportsDirectory: 'src/coverage',
      reporter: ['html', 'lcovonly']
    },
    server: {
      deps: {
        inline: [/@angular\//]
      }
    }
  }
});
