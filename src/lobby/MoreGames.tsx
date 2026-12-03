import type { ComponentType, ReactNode } from 'react'
import { money } from '../lib/format'
import { MORE_GAMES, useAppStore, type GameId, type MoreGameId } from '../store/appStore'
import { selectCanChoosePaiGowBankroll, selectPaiGowHasRun, usePaiGowStore } from '../store/paigowStore'
import { useSharedBankroll } from '../store/sharedBankroll'
import { chooser, rackFor } from './rack'
import { Stake } from './Stake'
import { PaiGowArt } from './TableArt'

/**
 * The tables kept off the lobby floor, each a row in Settings: its picture,
 * its headline rules and limits, its rack, and a seat.
 *
 * A table joins by its id going into `MORE_GAMES` (appStore.ts) and its row
 * into `ROWS` here; the type of `ROWS` makes the one need the other.
 */
interface RowProps {
  /** Sit down at the table: Settings closes on the way. */
  onSit(id: GameId): void
}

const ROWS: Record<MoreGameId, ComponentType<RowProps>> = {
  paigow: PaiGowRow,
}

export function MoreGames({ onSit }: RowProps) {
  return (
    <div className="more-games">
      {MORE_GAMES.map((id) => {
        const Row = ROWS[id]
        return <Row key={id} onSit={onSit} />
      })}
    </div>
  )
}

function PaiGowRow({ onSit }: RowProps) {
  const ready = usePaiGowStore((s) => s.ready)
  const own = usePaiGowStore((s) => s.profile.bankroll)
  const limits = usePaiGowStore((s) => s.game.limits)
  const free = usePaiGowStore((s) => s.game.rules.commissionFree)
  const can = usePaiGowStore(selectCanChoosePaiGowBankroll)
  const hasRun = usePaiGowStore(selectPaiGowHasRun)
  const choose = usePaiGowStore((s) => s.chooseBankroll)
  const shared = useSharedBankroll((s) => s.shared)
  const sharedBankroll = useSharedBankroll((s) => s.bankroll)
  const lastGame = useAppStore((s) => s.lastGame)

  return (
    <GameRow
      id="paigow"
      title="Pai Gow"
      tagline="Pai Gow Poker"
      lines={['Joker semi-wild · five cards high, two low', free ? 'No commission · Fortune Bonus' : '5% commission · Fortune Bonus']}
      limits={`${money(limits.minBet)}–${money(limits.maxBet)}`}
      art={<PaiGowArt />}
      bankroll={rackFor(ready, own, shared, sharedBankroll)}
      onChooseBankroll={chooser('paigow', can, shared, own, choose)}
      shared={shared}
      hasRun={hasRun}
      featured={lastGame === 'paigow'}
      onSit={() => onSit('paigow')}
    />
  )
}

function GameRow({
  id,
  title,
  tagline,
  lines,
  limits,
  art,
  bankroll,
  onChooseBankroll,
  shared,
  hasRun,
  featured,
  onSit,
}: {
  id: GameId
  title: string
  tagline: string
  lines: string[]
  limits: string
  art: ReactNode
  bankroll: number | null
  onChooseBankroll?(amount: number): void
  shared: boolean
  hasRun: boolean
  /** The table you were last at: the button takes you back to it. */
  featured: boolean
  onSit(): void
}) {
  return (
    <article className={`more-game more-game--${id}${featured ? ' is-featured' : ''}`}>
      <div className="more-game__top">
        {/* Drawn at its lobby size and shrunk, so the picture keeps its proportions. */}
        <div className="more-game__art" aria-hidden="true">
          <div className="more-game__canvas">{art}</div>
        </div>
        <div className="more-game__info">
          <span className="eyebrow more-game__tagline">{tagline}</span>
          <h3 className="more-game__title">{title}</h3>
          <ul className="more-game__rules">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <span className="more-game__limits">
            Limits <span className="num">{limits}</span>
          </span>
        </div>
      </div>
      <div className="more-game__foot">
        <Stake title={title} bankroll={bankroll} onChooseBankroll={onChooseBankroll} shared={shared} hasRun={hasRun} />
        <button type="button" className="btn btn--gold" onClick={onSit}>
          {featured ? 'Return to table' : 'Take a seat'}
        </button>
      </div>
    </article>
  )
}
