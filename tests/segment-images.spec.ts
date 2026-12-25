/** As 5 fotos dos segmentos (data/site.ts) devem ser arquivos distintos. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { site } from '../data/site'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('site.segments — fotos', () => {
  it('5 imagens com hashes distintos', () => {
    const hashes = site.segments.map((s) =>
      createHash('sha256').update(readFileSync(resolve(root, 'public', s.image.slice(1)))).digest('hex'),
    )
    expect(hashes).toHaveLength(5)
    expect(new Set(hashes).size).toBe(5)
  })
})
