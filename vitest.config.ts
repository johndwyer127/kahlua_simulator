import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/__tests__/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'src/utils/**',
        'src/cat/KahluaAI.ts',
        'src/cat/KahluaAnimator.ts',
        'src/cat/KahluaGeometry.ts',
        'src/collision/CollisionWorld.ts',
      ],
    },
  },
})
