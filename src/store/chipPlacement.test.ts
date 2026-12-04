import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * One click on the felt puts down exactly the chip in hand, at every table and
 * on every spot. There is no table minimum for a first chip to be lifted to,
 * and no dealer's increment for it to be snapped to.
 */

function storage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

async function freshFloor() {
  vi.resetModules()
  vi.stubGlobal('localStorage', storage())
  const { useGameStore } = await import('./gameStore')
  const { useCrapsStore } = await import('./crapsStore')
  const { useBaccaratStore } = await import('./baccaratStore')
  const { useRouletteStore } = await import('./rouletteStore')
  const { useUthStore } = await import('./uthStore')
  const { usePaiGowStore } = await import('./paigowStore')
  await Promise.all([
    useGameStore.getState().init(),
    useCrapsStore.getState().init(),
    useBaccaratStore.getState().init(),
    useRouletteStore.getState().init(),
    useUthStore.getState().init(),
    usePaiGowStore.getState().init(),
  ])
  return { useGameStore, useCrapsStore, useBaccaratStore, useRouletteStore, useUthStore, usePaiGowStore }
}

describe('a click on the felt', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('puts a $5 chip on the craps pass line as $5, and the shooter may throw', async () => {
    const { useCrapsStore } = await freshFloor()
    const store = useCrapsStore.getState()
    store.setChip(5)
    store.placeAt('passLine')
    const { game } = useCrapsStore.getState()
    expect(game.bets.passLine.amount).toBe(5)
    const { canRoll } = await import('../engine/craps/craps')
    expect(canRoll(game).ok).toBe(true)
  })

  it('puts exactly the chip on every other craps spot, odd increments included', async () => {
    const { useCrapsStore } = await freshFloor()
    const store = useCrapsStore.getState()
    store.setChip(5)
    store.placeAt('place', 6)
    store.placeAt('field')
    store.setChip(1)
    store.placeAt('horn')
    store.placeAt('ce')
    const { bets } = useCrapsStore.getState().game
    expect(bets['place-6'].amount).toBe(5)
    expect(bets.field.amount).toBe(5)
    expect(bets.horn.amount).toBe(1)
    expect(bets.ce.amount).toBe(1)
  })

  it('adds one chip at a time to a spot already covered', async () => {
    const { useCrapsStore } = await freshFloor()
    const store = useCrapsStore.getState()
    store.setChip(5)
    store.placeAt('passLine')
    store.placeAt('passLine')
    store.setChip(1)
    store.placeAt('passLine')
    expect(useCrapsStore.getState().game.bets.passLine.amount).toBe(11)
  })

  it('puts a $5 chip on Banker, Player or a side bet as $5', async () => {
    const { useBaccaratStore } = await freshFloor()
    const store = useBaccaratStore.getState()
    store.setChip(5)
    store.placeAt('banker')
    store.placeAt('tie')
    const { bets } = useBaccaratStore.getState().game
    expect(bets.banker).toBe(5)
    expect(bets.tie).toBe(5)
  })

  it('puts a $1 chip on a roulette number or an outside box as $1', async () => {
    const { useRouletteStore } = await freshFloor()
    const store = useRouletteStore.getState()
    store.setChip(1)
    store.placeAt('red')
    store.placeAt('straight:17')
    const { bets } = useRouletteStore.getState().game
    expect(bets.red.amount).toBe(1)
    expect(bets['straight:17'].amount).toBe(1)
  })

  it('puts a $5 chip on the Ultimate Texas Hold’em Ante as $5, matched on the Blind', async () => {
    const { useUthStore } = await freshFloor()
    const store = useUthStore.getState()
    store.setChip(5)
    store.placeAt('ante')
    store.placeAt('trips')
    const { bets } = useUthStore.getState().game
    expect(bets).toMatchObject({ ante: 5, blind: 5, trips: 5 })
  })

  it('puts a $5 chip on the Pai Gow bet as $5', async () => {
    const { usePaiGowStore } = await freshFloor()
    const store = usePaiGowStore.getState()
    store.setChip(5)
    store.placeAt('wager')
    store.placeAt('fortune')
    const { bets } = usePaiGowStore.getState().game
    expect(bets).toMatchObject({ wager: 5, fortune: 5 })
  })

  it('puts a $5 chip in the blackjack circle as $5', async () => {
    const { useGameStore } = await freshFloor()
    useGameStore.getState().addChip(5)
    expect(useGameStore.getState().game.pendingBet).toBe(5)
  })
})
