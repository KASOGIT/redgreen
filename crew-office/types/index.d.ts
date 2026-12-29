export type DeskState = {
  agentIds: string[]
  tool?: string
  // The runs that ended done, and the ones that ended in an error or a refusal.
  count?: number
  failed?: number
  mark?: 'done' | 'failed'
  until?: number
  target?: string
  outcome?: string
  // The agent that acted last.
  last?: string
  // The last run to end: whose, how it went, and what it was for.
  result?: { agentId: string; isGood: boolean; outcome: string; tasks: string[] }
}

export type Note = {
  desc?: string
  label?: string
  started?: number
  model?: string
  effort?: string
  tokens?: number
  window?: number
  samples?: number[]
  status?: string
}

export type FeedEvent = { at: number; label: string; text: string }

export type Office = {
  desks: { [slot: string]: DeskState }
  deskOf: { [agentId: string]: string }
  agents?: { [id: string]: Note }
  usage?: { percent?: number; usd?: number; fiveHour?: number; sevenDay?: number }
  // Written by older versions; only the session reset still clears it.
  feed?: FeedEvent[]
}

declare module 'claude-code' {
  interface PluginState {
    'crew-office': { office: Office }
  }
}
