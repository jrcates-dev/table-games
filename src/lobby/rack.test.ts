import { describe, expect, it, vi } from 'vitest'
import { useSessionNets } from '../store/sessionNets'
import { chooser, rackFor } from './rack'

describe("a table's rack before you sit down", () => {
  it('waits for the table to load, then shows its own rack or the shared one', () => {
    expect(rackFor(false, 1_000, false, 5_000)).toBeNull()
    expect(rackFor(true, 1_000, false, 5_000)).toBe(1_000)
    expect(rackFor(true, 1_000, true, 5_000)).toBe(5_000)
  })

  it('cannot be chosen mid-hand, or while every table shares one bankroll', () => {
    expect(chooser('paigow', false, false, 1_000, vi.fn())).toBeUndefined()
    expect(chooser('paigow', true, true, 1_000, vi.fn())).toBeUndefined()
  })

  it('starts the table’s count for the session again only when the figure changes', () => {
    const choose = vi.fn()
    useSessionNets.setState({ paigow: 250, blackjack: 75 })
    const pick = chooser('paigow', true, false, 1_000, choose)!

    pick(1_000)
    expect(choose).toHaveBeenLastCalledWith(1_000)
    expect(useSessionNets.getState().paigow).toBe(250)

    pick(2_500)
    expect(choose).toHaveBeenLastCalledWith(2_500)
    expect(useSessionNets.getState().paigow).toBe(0)
    expect(useSessionNets.getState().blackjack).toBe(75)
  })
})
