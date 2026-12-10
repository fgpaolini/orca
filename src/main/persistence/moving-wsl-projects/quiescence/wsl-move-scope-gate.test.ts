import { describe, expect, it } from 'vitest'
import { assessWslMoveScopeTerminals } from './wsl-move-scope-gate'

const scope = { workspaceIds: ['wt-moving'], workspaceKeys: new Set(['wt-moving']) }
const deps = {
  gateInputs: async () => ({ panes: [], runningAutomationRunIds: [], activeDispatchIds: [] }),
  liveSessionIds: async () => ['session-1']
}

describe("a planned move's terminal gate", () => {
  it('waits on a restored pane main has not attached and on a run the export holds back', async () => {
    const verdict = await assessWslMoveScopeTerminals(
      deps,
      {
        attachedPanes: [
          { paneKey: 'tab-1:leaf-1', sessionId: 'session-1', workspaceId: 'wt-moving' }
        ]
      },
      scope,
      { inFlightAutomationRunIds: ['run-1'] }
    )
    expect(verdict).toEqual({
      verdict: 'blocked',
      blockers: [
        { kind: 'unverifiable', ids: ['tab-1:leaf-1'], actions: ['wait', 'skip-project'] },
        { kind: 'automation-running', ids: ['run-1'], actions: ['wait', 'skip-project'] }
      ]
    })
  })

  it('passes a quiet scope', async () => {
    const verdict = await assessWslMoveScopeTerminals(deps, {}, scope, {
      inFlightAutomationRunIds: []
    })
    expect(verdict.verdict).toBe('ready')
  })
})
