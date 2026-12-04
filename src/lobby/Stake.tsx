import { MoneyInput } from '../components/controls'
import { Money } from '../components/Money'
import { money } from '../lib/format'
import { MAX_STARTING_BANKROLL, MIN_STARTING_BANKROLL } from '../store/stake'

/**
 * A table's rack before you sit down at it, on its card in the lobby or on its
 * row under More games in Settings: a field while it can be chosen (see
 * `chooser` in rack.ts), otherwise the figure.
 */
export function Stake({
  title,
  bankroll,
  onChooseBankroll,
  shared,
  hasRun,
}: {
  /** The table's name, for the field's label. */
  title: string
  bankroll: number | null
  /** Present whenever the rack can be chosen: see `chooser`. */
  onChooseBankroll?(amount: number): void
  /** The rack is the one bankroll every table plays from. */
  shared: boolean
  /** The table has been played, so a new amount ends the run under way. */
  hasRun: boolean
}) {
  if (bankroll === null) {
    // Still being read from storage: the space is held, so nothing moves when it arrives.
    return <div className="game-card__bankroll" aria-busy="true" />
  }
  if (!onChooseBankroll) {
    return (
      <div className="game-card__bankroll">
        <span className="eyebrow">{shared ? 'Shared rack' : 'Your rack'}</span>
        <Money value={bankroll} />
      </div>
    )
  }
  return (
    // Typing in the field must not also sit the player down.
    <div
      className="game-card__bankroll game-card__stake"
      onClick={(event) => event.stopPropagation()}
      title={
        hasRun
          ? `A new amount, ${money(MIN_STARTING_BANKROLL)} – ${money(MAX_STARTING_BANKROLL)}, ends this run (saved to your history like a buy-back) and starts a fresh one.`
          : undefined
      }
    >
      <span className="eyebrow">{hasRun ? 'Your rack' : 'Buy in for'}</span>
      <MoneyInput value={bankroll} onCommit={onChooseBankroll} label={`${title}: ${hasRun ? 'your rack' : 'buy in for'}`} />
      {/* Once played, the field says no more: the pointer's note above explains a new amount. */}
      {!hasRun && <span className="game-card__stake-hint">{`${money(MIN_STARTING_BANKROLL)} – ${money(MAX_STARTING_BANKROLL)}`}</span>}
    </div>
  )
}
