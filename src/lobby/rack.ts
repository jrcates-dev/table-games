import type { GameId } from '../store/appStore'
import { clearSessionNets } from '../store/sessionNets'

/** While the bankroll is shared every table shows the one rack; null while the table is still being read from storage. */
export function rackFor(ready: boolean, own: number, shared: boolean, sharedBankroll: number): number | null {
  return ready ? (shared ? sharedBankroll : own) : null
}

/**
 * The rack is the player's to choose whenever nothing is in play, unless it is
 * the one shared bankroll, which is reset from Settings instead. A new figure
 * resets that table's rack, and so its count for the session; the same figure
 * handed back is no change at all.
 */
export function chooser(
  id: GameId,
  can: boolean,
  shared: boolean,
  own: number,
  choose: (amount: number) => void,
): ((amount: number) => void) | undefined {
  if (!can || shared) return undefined
  return (amount) => {
    if (amount !== own) clearSessionNets(id)
    choose(amount)
  }
}
