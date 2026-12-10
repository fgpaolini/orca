import { describe, expect, it, vi } from 'vitest'
import { assessWslMoveTerminals, type WslMoveGateInputs } from './wsl-move-terminal-gate'
import { withWslMoveRestoredPanes } from './wsl-move-restored-panes'

const scope = { workspaceIds: ['wt-moving'], workspaceKeys: new Set(['wt-moving']) }
const none: WslMoveGateInputs = { panes: [], runningAutomationRunIds: [], activeDispatchIds: [] }
const restored = { paneKey: 'tab-1:leaf-1', sessionId: 'session-1', workspaceId: 'wt-moving' }

async function verdict(
  attached: (typeof restored)[],
  live: readonly string[] | null,
  inputs: WslMoveGateInputs = none
) {
  return assessWslMoveTerminals(
    await withWslMoveRestoredPanes(inputs, attached, scope, async () => live)
  )
}

describe('a restored pane the window bound before main attached it', () => {
  it('holds the move while the daemon still runs its session', async () => {
    expect(await verdict([restored], ['session-1'])).toEqual({
      verdict: 'blocked',
      blockers: [{ kind: 'unverifiable', ids: ['tab-1:leaf-1'], actions: ['wait', 'skip-project'] }]
    })
  })

  it('holds the move when the daemon cannot say', async () => {
    expect((await verdict([restored], null)).verdict).toBe('blocked')
  })

  it('lets the move go once the session is gone: nothing can reattach', async () => {
    expect((await verdict([restored], [])).verdict).toBe('ready')
  })

  it('leaves a pane main already lists to the gate, and another project’s pane alone', async () => {
    const ask = vi.fn(async () => ['session-1'])
    const listed: WslMoveGateInputs = {
      ...none,
      panes: [{ paneKey: 'tab-1:leaf-1', foreground: 'shell-idle', scrollbackBytes: 0 }]
    }
    await withWslMoveRestoredPanes(listed, [restored], scope, ask)
    await withWslMoveRestoredPanes(none, [{ ...restored, workspaceId: 'wt-other' }], scope, ask)
    expect(ask).not.toHaveBeenCalled()
  })
})
