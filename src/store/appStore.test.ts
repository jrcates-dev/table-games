import { describe, expect, it } from 'vitest'
import { GAMES, LOBBY_GAMES, MORE_GAMES } from './appStore'

describe('where each table is found', () => {
  it('puts five tables on the lobby floor', () => {
    expect(LOBBY_GAMES).toHaveLength(5)
  })

  it('offers every table exactly once, on the floor or under More games', () => {
    const offered = [...LOBBY_GAMES, ...MORE_GAMES]
    expect([...offered].sort()).toEqual(GAMES.map((g) => g.id).sort())
    expect(new Set(offered).size).toBe(offered.length)
  })

  it('keeps Pai Gow Poker under More games', () => {
    expect(MORE_GAMES).toContain('paigow')
  })
})
