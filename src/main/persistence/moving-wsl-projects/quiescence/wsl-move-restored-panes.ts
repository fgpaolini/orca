/**
 * Right after a launch the window binds restored panes to their daemon sessions before main
 * attaches them, so the gate's own list of live terminals misses them, and a move would run while
 * one is about to reattach on the old project. A pane the window counts as running that main does
 * not list yet, whose session the daemon still runs (or can't say), waits as `unverifiable` until
 * main attaches it and the gate can judge it. A dead session can't reattach, so it doesn't wait.
 */
import type { WslMoveRequest } from '../../../../shared/wsl-move/wsl-move-driver-types'
import type { WslMoveTerminalScope } from '../execution/wsl-move-driver-ports'
import type { WslMoveGateInputs } from './wsl-move-terminal-gate'

/** Live sessions the daemon vouches for among `ids`; null when it could not answer. */
export type WslMoveLiveSessionIds = (ids: readonly string[]) => Promise<readonly string[] | null>

export async function withWslMoveRestoredPanes(
  inputs: WslMoveGateInputs,
  attachedPanes: WslMoveRequest['attachedPanes'],
  scope: WslMoveTerminalScope,
  liveSessionIds: WslMoveLiveSessionIds
): Promise<WslMoveGateInputs> {
  const known = new Set(inputs.panes.map((pane) => pane.paneKey))
  const unattached = (attachedPanes ?? []).filter(
    (pane) =>
      !known.has(pane.paneKey) &&
      (scope.workspaceKeys.has(pane.workspaceId) || scope.workspaceIds.includes(pane.workspaceId))
  )
  if (unattached.length === 0) {
    return inputs
  }
  const live = await liveSessionIds(unattached.map((pane) => pane.sessionId)).catch(() => null)
  const waiting = unattached.filter((pane) => live === null || live.includes(pane.sessionId))
  return waiting.length === 0
    ? inputs
    : {
        ...inputs,
        panes: [
          ...inputs.panes,
          ...waiting.map((pane) => ({
            paneKey: pane.paneKey,
            foreground: 'unverifiable' as const,
            scrollbackBytes: 0
          }))
        ]
      }
}
