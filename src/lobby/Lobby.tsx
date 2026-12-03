import { motion, useReducedMotion, useSpring, type MotionStyle } from 'motion/react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { play } from '../audio'
import { ruleLines } from '../blackjack/rulesText'
import { CardFace } from '../components/PlayingCard'
import { ChipStack } from '../components/ChipStack'
import { CssDie } from '../components/CssDie'
import { MuteButton, Monogram } from '../components/TopBar'
import { DEFAULT_RULE_PRESET, RULE_PRESETS } from '../engine/rules'
import { houseEdge } from '../engine/roulette/bets'
import { TRIPS_TABLES } from '../engine/uth/rules'
import { useCompact, usePortrait } from '../lib/compact'
import { money, percent } from '../lib/format'
import { useAppStore, type GameId } from '../store/appStore'
import { selectBaccaratHasRun, selectCanChooseBaccaratBankroll, useBaccaratStore } from '../store/baccaratStore'
import { selectCanChooseCrapsBankroll, selectCrapsBankrollHasRun, useCrapsStore } from '../store/crapsStore'
import { selectBankrollHasRun, selectCanChooseBankroll, useGameStore } from '../store/gameStore'
import { selectCanChooseRouletteBankroll, selectRouletteHasRun, useRouletteStore } from '../store/rouletteStore'
import { useSharedBankroll } from '../store/sharedBankroll'
import { selectCanChooseUthBankroll, selectUthHasRun, useUthStore } from '../store/uthStore'
import { LobbySettings, SettingsButton } from './LobbySettings'
import { CrestRays, MarqueeBulbs, NeonWord, SuitPips } from './Sign'
import { chooser, rackFor } from './rack'
import { Stake } from './Stake'
import { BaccaratArt, RouletteArt, UthArt } from './TableArt'
import { UpdatePill } from './UpdatePill'

/**
 * Whether the lobby has already risen into view this visit. The tables rise
 * one by one the first time; standing up from one and walking back finds them
 * already standing, with only the room's own move between the two.
 */
let entered = false

/**
 * The lobby.
 *
 * The first thing anyone sees, so it carries the whole identity: the name in
 * lights on a Vegas marquee, the casino floor behind it, and five tables to
 * choose between — each with its limit sign lit, its rules, and your own rack
 * before you sit down. It is one screen, never a scroll: the tables kept off
 * the floor (Pai Gow Poker), the bankroll across every table, and the sound
 * and look every table shares are in Settings, behind the gear.
 */
export function Lobby() {
  const [entrance] = useState(() => !entered)
  useEffect(() => {
    entered = true
  }, [])
  // On a phone, upright or sideways, the sign gives its height to the tables:
  // the lobby opens on the cards, with only the gear and mute buttons above them.
  const portrait = usePortrait()
  const compact = useCompact()
  const signless = portrait || compact
  const [settingsOpen, setSettingsOpen] = useState(false)
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const go = useAppStore((s) => s.go)
  const lastGame = useAppStore((s) => s.lastGame)
  const bjBankroll = useGameStore((s) => s.profile.bankroll)
  const bjReady = useGameStore((s) => s.ready)
  const rulePreset = useGameStore((s) => s.profile.settings.rulePreset)
  const crapsBankroll = useCrapsStore((s) => s.profile.bankroll)
  const crapsReady = useCrapsStore((s) => s.ready)
  const bjTable = useGameStore((s) => s.table())
  const crapsTable = useCrapsStore((s) => s.table())
  const bjChoosing = useGameStore(selectCanChooseBankroll)
  const crapsChoosing = useCrapsStore(selectCanChooseCrapsBankroll)
  const bjHasRun = useGameStore(selectBankrollHasRun)
  const crapsHasRun = useCrapsStore(selectCrapsBankrollHasRun)
  const chooseBj = useGameStore((s) => s.chooseBankroll)
  const chooseCraps = useCrapsStore((s) => s.chooseBankroll)
  const baBankroll = useBaccaratStore((s) => s.profile.bankroll)
  const baReady = useBaccaratStore((s) => s.ready)
  const baLimits = useBaccaratStore((s) => s.game.limits)
  const baChoosing = useBaccaratStore(selectCanChooseBaccaratBankroll)
  const baHasRun = useBaccaratStore(selectBaccaratHasRun)
  const chooseBa = useBaccaratStore((s) => s.chooseBankroll)
  const roBankroll = useRouletteStore((s) => s.profile.bankroll)
  const roReady = useRouletteStore((s) => s.ready)
  const roWheel = useRouletteStore((s) => s.game.wheel)
  const roLimits = useRouletteStore((s) => s.game.limits)
  const roChoosing = useRouletteStore(selectCanChooseRouletteBankroll)
  const roHasRun = useRouletteStore(selectRouletteHasRun)
  const chooseRo = useRouletteStore((s) => s.chooseBankroll)
  const uthBankroll = useUthStore((s) => s.profile.bankroll)
  const uthReady = useUthStore((s) => s.ready)
  const uthLimits = useUthStore((s) => s.game.limits)
  const uthTrips = useUthStore((s) => s.game.tripsTable)
  const uthChoosing = useUthStore(selectCanChooseUthBankroll)
  const uthHasRun = useUthStore(selectUthHasRun)
  const chooseUth = useUthStore((s) => s.chooseBankroll)
  const shared = useSharedBankroll((s) => s.shared)
  const sharedBankroll = useSharedBankroll((s) => s.bankroll)

  const preset = RULE_PRESETS[rulePreset] ?? RULE_PRESETS[DEFAULT_RULE_PRESET]
  const bjRules = ruleLines(preset.rules)

  // While the bankroll is shared every card shows the one rack, and it is set
  // from Settings rather than card by card.
  const rack = (ready: boolean, own: number) => rackFor(ready, own, shared, sharedBankroll)
  const choose = (id: GameId, can: boolean, own: number, fn: (amount: number) => void) => chooser(id, can, shared, own, fn)

  const sit = (id: GameId) => {
    play('chipStack', { count: 3 })
    go(id)
  }

  return (
    <main className={signless ? 'lobby lobby--signless' : 'lobby'}>
      <div className="lobby__corner">
        <SettingsButton open={settingsOpen} onOpen={() => setSettingsOpen(true)} />
        <MuteButton />
      </div>
      <UpdatePill />

      {signless ? (
        <h1 className="sr-only">Casino Table Games</h1>
      ) : (
        <motion.header
          className="lobby__head"
          initial={entrance ? { opacity: 0, y: -14 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="marquee">
            <MarqueeBulbs />
            <div className="marquee__crest">
              <CrestRays />
              <Monogram size={58} />
            </div>
            <h1 className="lobby__title" aria-label="Casino">
              <NeonWord word="CASINO" flicker={entrance} />
            </h1>
            <p className="lobby__subtitle">
              <span className="lobby__rule" />
              <SuitPips suits={['S', 'H']} />
              Table Games
              <SuitPips suits={['D', 'C']} />
              <span className="lobby__rule" />
            </p>
          </div>
        </motion.header>
      )}

      <div className="lobby__games">
        <GameCard
          id="blackjack"
          index={0}
          entrance={entrance}
          title="Blackjack"
          tagline={preset.name.split('·')[0].trim()}
          lines={bjRules.slice(0, 5)}
          bankroll={rack(bjReady, bjBankroll)}
          onChooseBankroll={choose('blackjack', bjChoosing, bjBankroll, chooseBj)}
          shared={shared}
          hasRun={bjHasRun}
          featured={lastGame === 'blackjack'}
          onSit={() => sit('blackjack')}
          art={<BlackjackArt />}
          limits={`${money(bjTable.minBet)}–${money(bjTable.maxBet)}`}
        />
        <GameCard
          id="craps"
          index={1}
          entrance={entrance}
          title="Craps"
          tagline="Casino Main Pit"
          lines={['3-4-5x odds', 'Field pays double on 2, triple on 12', 'All · Tall · Small', 'Fire Bet', 'Buy the 4 & 10 for 5%']}
          bankroll={rack(crapsReady, crapsBankroll)}
          onChooseBankroll={choose('craps', crapsChoosing, crapsBankroll, chooseCraps)}
          shared={shared}
          hasRun={crapsHasRun}
          featured={lastGame === 'craps'}
          onSit={() => sit('craps')}
          art={<CrapsArt />}
          limits={`${money(crapsTable.minBet)}–${money(crapsTable.maxBet)}`}
        />
        <GameCard
          id="baccarat"
          index={2}
          entrance={entrance}
          title="Baccarat"
          tagline="Casino Mini-Baccarat"
          lines={['Eight-deck shoe', 'Banker pays 5% commission', 'Tie pays 8 to 1', 'Pairs 11 to 1 · Dragon Bonus', 'Bead plate & live shoe odds']}
          bankroll={rack(baReady, baBankroll)}
          onChooseBankroll={choose('baccarat', baChoosing, baBankroll, chooseBa)}
          shared={shared}
          hasRun={baHasRun}
          featured={lastGame === 'baccarat'}
          onSit={() => sit('baccarat')}
          art={<BaccaratArt />}
          limits={`${money(baLimits.minBet)}–${money(baLimits.maxBet)}`}
        />
        <GameCard
          id="roulette"
          index={3}
          entrance={entrance}
          title="Roulette"
          tagline={roWheel === 'double' ? 'Casino Main Floor' : 'Casino High Limit'}
          lines={[
            roWheel === 'double' ? 'Double-zero wheel' : 'Single-zero wheel',
            roWheel === 'double' ? 'Single zero in the high-limit room' : 'Double zero on the main floor',
            `Every bet ${percent(houseEdge({ kind: 'straight', numbers: [1] }, roWheel), 2)}${roWheel === 'double' ? ' but the Top Line' : ''}`,
            'Splits, corners, streets & lines',
            'Tote board of the last spins',
          ]}
          bankroll={rack(roReady, roBankroll)}
          onChooseBankroll={choose('roulette', roChoosing, roBankroll, chooseRo)}
          shared={shared}
          hasRun={roHasRun}
          featured={lastGame === 'roulette'}
          onSit={() => sit('roulette')}
          art={<RouletteArt />}
          limits={`${money(roLimits.tableMin)}–${money(roLimits.maxOutside)}`}
        />
        <GameCard
          id="uth"
          index={4}
          entrance={entrance}
          title="Hold'em"
          tagline="Ultimate Texas"
          lines={['Ante · Blind · Play · Trips', 'Raise 4x, 2x, then 1x', 'Dealer opens with a pair', `Trips ${TRIPS_TABLES[uthTrips].name}`, 'A coach for every decision']}
          bankroll={rack(uthReady, uthBankroll)}
          onChooseBankroll={choose('uth', uthChoosing, uthBankroll, chooseUth)}
          shared={shared}
          hasRun={uthHasRun}
          featured={lastGame === 'uth'}
          onSit={() => sit('uth')}
          art={<UthArt />}
          limits={`${money(uthLimits.minAnte)}–${money(uthLimits.maxAnte)}`}
        />
      </div>

      <LobbySettings open={settingsOpen} onClose={closeSettings} />
    </main>
  )
}

function GameCard({
  id,
  index,
  entrance,
  title,
  tagline,
  lines,
  bankroll,
  onChooseBankroll,
  shared,
  hasRun,
  featured,
  onSit,
  art,
  limits,
}: {
  id: GameId
  index: number
  /** Rise into place in turn, rather than simply be there. */
  entrance: boolean
  title: string
  tagline: string
  lines: string[]
  bankroll: number | null
  /**
   * Present whenever no hand or roll is in play: the rack is the player's to
   * choose before they sit down, rather than a number the house picked.
   */
  onChooseBankroll?(amount: number): void
  /** The rack is the one bankroll every table plays from. */
  shared: boolean
  /** The table has been played, so a new amount ends the run under way. */
  hasRun: boolean
  featured: boolean
  onSit(): void
  art: ReactNode
  /** What the limit sign at the table reads. */
  limits: string
}) {
  // The card itself holds still, so its words stay sharp and its button stays
  // where the pointer is aiming. Only the picture answers the pointer: what
  // lies on the felt leans a few pixels toward it and the felt away, from -1
  // to 1 across the card. A mouse only, and never with reduced motion asked for.
  const reduceMotion = useReducedMotion()
  const px = useSpring(0, { stiffness: 150, damping: 20 })
  const py = useSpring(0, { stiffness: 150, damping: 20 })

  return (
    <motion.article
      className={`game-card game-card--${id}${featured ? ' is-featured' : ''}`}
      initial={entrance ? { opacity: 0, y: 40 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 + index * 0.14, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={(event) => {
        if (reduceMotion || event.pointerType !== 'mouse') return
        const rect = event.currentTarget.getBoundingClientRect()
        px.set(((event.clientX - rect.left) / rect.width) * 2 - 1)
        py.set(((event.clientY - rect.top) / rect.height) * 2 - 1)
      }}
      onPointerEnter={() => play('hover')}
      onPointerLeave={() => {
        px.set(0)
        py.set(0)
      }}
      onClick={onSit}
    >
      <motion.div className="game-card__art" style={{ '--px': px, '--py': py } as MotionStyle}>
        {/* The picture as drawn, scaled whole to the card's picture box on a short screen (see responsive.css). */}
        <div className="game-card__canvas">{art}</div>
        <div className="limit-sign" aria-label={`Table limits ${limits}`}>
          <span className="limit-sign__label">Limits</span>
          <span className="limit-sign__value">{limits}</span>
        </div>
      </motion.div>
      <div className="game-card__body">
        <span className="eyebrow game-card__tagline">{tagline}</span>
        <h2 className="game-card__title">{title}</h2>
        <ul className="game-card__rules">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className="game-card__foot">
          <Stake title={title} bankroll={bankroll} onChooseBankroll={onChooseBankroll} shared={shared} hasRun={hasRun} />
          <button
            type="button"
            className="btn btn--gold"
            onClick={(event) => {
              event.stopPropagation()
              onSit()
            }}
          >
            {featured ? 'Return to table' : 'Take a seat'}
          </button>
        </div>
      </div>
    </motion.article>
  )
}

function BlackjackArt() {
  return (
    <div className="art art--blackjack">
      <div className="art__felt" />
      <div className="art__cards">
        <div className="art__card art__card--a">
          <CardFace rank="A" suit="S" />
        </div>
        <div className="art__card art__card--b">
          <CardFace rank="K" suit="H" />
        </div>
      </div>
      <div className="art__chips art__chips--left">
        <div className="art__stack">
          <ChipStack amount={125} size={56} tilt={40} seed={4} billboard={false} />
        </div>
      </div>
      <div className="art__chips art__chips--right">
        <div className="art__stack">
          <ChipStack amount={1500} size={56} tilt={40} seed={9} billboard={false} />
        </div>
      </div>
    </div>
  )
}

function CrapsArt() {
  return (
    <div className="art art--craps">
      <div className="art__felt" />
      <div className="art__dice">
        <CssDie size={58} className="art__die art__die--a" />
        <CssDie size={58} className="art__die art__die--b" />
      </div>
      <div className="art__puck">ON</div>
      <div className="art__chips">
        <div className="art__stack" style={{ left: -34 }}>
          <ChipStack amount={60} size={58} tilt={40} seed={2} billboard={false} />
        </div>
      </div>
    </div>
  )
}
