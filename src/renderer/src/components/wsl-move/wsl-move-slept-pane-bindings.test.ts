import { describe, expect, it } from 'vitest'
import { makePaneKey } from '../../../../shared/workspace-layout/stable-pane-id'
import { collectWslMovePaneBindings } from './wsl-move-slept-pane-bindings'

const LIVE = '11111111-1111-4111-8111-111111111111'
const SLEPT = '22222222-2222-4222-8222-222222222222'

describe("a move's view of this window's panes", () => {
  it('reports a pane bound to a running session as attached, with its workspace, and a dead one as slept', () => {
    const state = {
      tabsByWorktree: { 'wt-1': [{ id: 'tab-1' }] },
      terminalLayoutsByTabId: {
        'tab-1': { ptyIdsByLeafId: { [LIVE]: 'session-live', [SLEPT]: 'session-slept' } }
      },
      ptyIdsByTabId: { 'tab-1': ['session-live'] }
    }
    expect(collectWslMovePaneBindings(state)).toEqual({
      sleptPanes: [{ paneKey: makePaneKey('tab-1', SLEPT), sessionId: 'session-slept' }],
      attachedPanes: [
        { paneKey: makePaneKey('tab-1', LIVE), sessionId: 'session-live', workspaceId: 'wt-1' }
      ]
    })
  })
})
