import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { Field, MoneyInput, Section, Toggle } from '../components/controls'
import { AppearanceSettings, SoundSettings } from '../components/GlobalSettings'
import { IconClose, IconSettings } from '../components/icons'
import { STARTING_BANKROLL } from '../engine/rules'
import { money } from '../lib/format'
import { gameMeta, useAppStore, type GameId } from '../store/appStore'
import { selectBaccaratHasRun, useBaccaratStore } from '../store/baccaratStore'
import { selectCrapsBankrollHasRun, useCrapsStore } from '../store/crapsStore'
import { selectBankrollHasRun, useGameStore } from '../store/gameStore'
import { selectPaiGowHasRun, usePaiGowStore } from '../store/paigowStore'
import { resetAllRacks, setSharedBankroll } from '../store/racks'
import { selectRouletteHasRun, useRouletteStore } from '../store/rouletteStore'
import { useSharedBankroll } from '../store/sharedBankroll'
import { clampStartingBankroll, MAX_STARTING_BANKROLL, MIN_STARTING_BANKROLL } from '../store/stake'
import { selectUthHasRun, useUthStore } from '../store/uthStore'
import { MoreGames } from './MoreGames'

/**
 * The lobby's gear: Settings for the whole app rather than for one table.
 *
 * Every table keeps its own settings drawer for its rules, coach and seat. What
 * lives here is what no one table owns: the tables kept off the floor, the
 * bankroll across every table, and the sound and look every table shares (the
 * same controls each table's drawer shows, so a change made in either is made
 * everywhere).
 */
export function SettingsButton({ open, onOpen }: { open: boolean; onOpen(): void }) {
  return (
    <button
      type="button"
      className={`icon-btn${open ? ' is-active' : ''}`}
      aria-label="Settings"
      aria-haspopup="dialog"
      aria-expanded={open}
      title="Settings · More games, bankroll, sound"
      onClick={() => {
        play('click')
        onOpen()
      }}
    >
      <IconSettings />
    </button>
  )
}

export function LobbySettings({ open, onClose }: { open: boolean; onClose(): void }) {
  const go = useAppStore((s) => s.go)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // A whoosh as the sheet moves, as a table's drawers make — not on first paint.
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current === open) return
    wasOpen.current = open
    play(open ? 'open' : 'close')
  }, [open])

  const sit = (id: GameId) => {
    play('chipStack', { count: 3 })
    onClose()
    go(id)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="lobby-settings__scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.aside
            className="lobby-settings"
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="drawer__head">
              <div>
                <span className="eyebrow">Table Games</span>
                <h2 className="drawer__title">Settings</h2>
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings" autoFocus>
                <IconClose />
              </button>
            </header>
            <div className="drawer__body settings lobby-settings__body">
              <Section title="More games">
                <MoreGames onSit={sit} />
                <p className="field__hint">Tables that aren't on the lobby floor. More will join them here.</p>
              </Section>
              <BankrollSettings />
              <SoundSettings />
              <AppearanceSettings />
              <Section title="About">
                <p className="field__hint lobby-settings__about">
                  Play money, for practice. Every table is dealt by real Las Vegas house rules, prices the house edge on every bet and coaches every
                  decision. Each table's own settings, behind its gear, hold its rules, coach and history.
                </p>
              </Section>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const LIST = new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' })

/**
 * The bankroll across every table: one carried between them or one at each,
 * and one figure for every rack at once — or, shared, for the one rack every
 * table plays from. Each table still files its own runs, so the reset is the
 * choice on each card made at every table at once, and it asks first: a table
 * that has been played closes its run on the way, and anything left in play
 * is swept off.
 */
function BankrollSettings() {
  const [amount, setAmount] = useState(STARTING_BANKROLL)
  const [asking, setAsking] = useState(false)
  const [done, setDone] = useState(false)
  const shared = useSharedBankroll((s) => s.shared)
  const lastGame = useAppStore((s) => s.lastGame)
  const ready = [
    useGameStore((s) => s.ready),
    useCrapsStore((s) => s.ready),
    useBaccaratStore((s) => s.ready),
    useRouletteStore((s) => s.ready),
    useUthStore((s) => s.ready),
    usePaiGowStore((s) => s.ready),
  ].every(Boolean)
  const played = [
    useGameStore(selectBankrollHasRun) && 'Blackjack',
    useCrapsStore(selectCrapsBankrollHasRun) && 'Craps',
    useBaccaratStore(selectBaccaratHasRun) && 'Baccarat',
    useRouletteStore(selectRouletteHasRun) && 'Roulette',
    useUthStore(selectUthHasRun) && "Hold'em",
    usePaiGowStore(selectPaiGowHasRun) && 'Pai Gow',
  ].filter((name) => name !== false)

  // The racks on the cards change as it happens; the button says so for a moment.
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => setDone(false), 2400)
    return () => clearTimeout(timer)
  }, [done])

  return (
    <Section title="Bankroll">
      <Toggle
        label="One bankroll for every table"
        hint={
          shared
            ? 'Every table plays from one bankroll. Turned off, each table keeps the figure it has then as its own rack.'
            : `Carry one bankroll from table to table, starting from your ${gameMeta(lastGame ?? 'blackjack').name} rack. Off, each table keeps its own.`
        }
        checked={shared}
        disabled={!ready}
        onChange={(on) => setSharedBankroll(on)}
      />
      <Field
        label={shared ? 'Reset your bankroll' : 'Buy in at every table'}
        hint={
          shared
            ? `Sets the bankroll every table shares, between ${money(MIN_STARTING_BANKROLL)} and ${money(MAX_STARTING_BANKROLL)}.`
            : `Sets every table's rack, Pai Gow's included, to one figure between ${money(MIN_STARTING_BANKROLL)} and ${money(MAX_STARTING_BANKROLL)}. The field on each card in the lobby still sets that table alone.`
        }
      >
        <div className="lobby-settings__reset">
          <MoneyInput value={amount} label={shared ? 'Reset your bankroll to' : 'Reset every rack to'} onCommit={(next) => setAmount(clampStartingBankroll(next))} />
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={!ready || asking}
            onClick={() => {
              play('click')
              setDone(false)
              setAsking(true)
            }}
          >
            {done ? (shared ? 'Bankroll reset' : 'Racks reset') : shared ? 'Reset bankroll' : 'Reset racks'}
          </button>
        </div>
      </Field>
      {asking && (
        <div className="confirm lobby-settings__confirm" role="alertdialog" aria-label={shared ? 'Reset your bankroll' : 'Reset every rack'}>
          <p>
            <strong>{shared ? `Reset your bankroll to ${money(amount)}?` : `Reset every rack to ${money(amount)}?`}</strong>{' '}
            {played.length > 0 &&
              `${LIST.format(played)} ${played.length === 1 ? 'closes its run' : 'close their runs'}, saved to your history like a buy-back. `}
            Chips on the felt and any hand in play are cleared.
            {shared && " This session's wins and losses start again from $0."}
          </p>
          <div className="confirm__buttons">
            <button
              type="button"
              className="btn btn--gold btn--sm"
              autoFocus
              onClick={() => {
                resetAllRacks(amount)
                play('chipStack', { count: 4 })
                setAsking(false)
                setDone(true)
              }}
            >
              {shared ? 'Reset bankroll' : 'Reset all racks'}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </Section>
  )
}
