import { makePaneKey, isTerminalLeafId } from '../../../../shared/workspace-layout/stable-pane-id'

type SleptPaneBinding = { paneKey: string; sessionId: string }
type AttachedPaneBinding = SleptPaneBinding & { workspaceId: string }

type PaneBindingState = {
  tabsByWorktree: Readonly<Record<string, readonly { id: string }[]>>
  terminalLayoutsByTabId: Readonly<Record<string, { ptyIdsByLeafId?: Record<string, string> }>>
  ptyIdsByTabId: Readonly<Record<string, readonly string[]>>
}

/**
 * What a move request carries of this window's panes, from one walk of its workspaces.
 * `sleptPanes`: every pane this window still binds to a session but runs no terminal for; a Sleep
 * keeps the binding here for wake while main retires it, so without these a move reads none of
 * their history. `attachedPanes`: every pane bound to a session this window counts as running.
 * After a launch these are bound before main attaches them, so main can't see them yet; the move
 * checks them with the daemon.
 */
export function collectWslMovePaneBindings(state: PaneBindingState): {
  sleptPanes: SleptPaneBinding[]
  attachedPanes: AttachedPaneBinding[]
} {
  const sleptPanes: SleptPaneBinding[] = []
  const attachedPanes: AttachedPaneBinding[] = []
  for (const [workspaceId, tabs] of Object.entries(state.tabsByWorktree)) {
    for (const tab of tabs) {
      const live = new Set(state.ptyIdsByTabId[tab.id] ?? [])
      const layout = state.terminalLayoutsByTabId[tab.id]
      for (const [leafId, sessionId] of Object.entries(layout?.ptyIdsByLeafId ?? {})) {
        if (!isTerminalLeafId(leafId) || !sessionId) {
          continue
        }
        const paneKey = makePaneKey(tab.id, leafId)
        if (live.has(sessionId)) {
          attachedPanes.push({ paneKey, sessionId, workspaceId })
        } else {
          sleptPanes.push({ paneKey, sessionId })
        }
      }
    }
  }
  return { sleptPanes, attachedPanes }
}
