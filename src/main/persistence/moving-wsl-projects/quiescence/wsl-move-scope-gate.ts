/**
 * The terminal gate for a planned move: main's own facts, plus restored panes the window bound
 * before main attached them, plus automation runs the export holds back. One place, so the
 * preview and the start judge a scope the same way.
 */
import type { WslMoveRequest } from '../../../../shared/wsl-move/wsl-move-driver-types'
import type { WslMoveDriverDeps, WslMoveTerminalScope } from '../execution/wsl-move-driver-ports'
import { withWslMoveInFlightAutomationRuns } from './wsl-move-in-flight-automations'
import { withWslMoveRestoredPanes } from './wsl-move-restored-panes'
import { assessWslMoveTerminals, type WslMoveGateVerdict } from './wsl-move-terminal-gate'

export async function assessWslMoveScopeTerminals(
  deps: Pick<WslMoveDriverDeps, 'gateInputs' | 'liveSessionIds'>,
  request: Pick<WslMoveRequest, 'attachedPanes'>,
  scope: WslMoveTerminalScope,
  exported: { inFlightAutomationRunIds: readonly string[] }
): Promise<WslMoveGateVerdict> {
  const inputs = await withWslMoveRestoredPanes(
    await deps.gateInputs(scope),
    request.attachedPanes,
    scope,
    deps.liveSessionIds ?? (async () => null)
  )
  return assessWslMoveTerminals(withWslMoveInFlightAutomationRuns(inputs, exported))
}
