// Decides whether a site lets us read a page. We follow robots.txt for everyone ("*") and for Claude by name.
// "ClaudeBot" is left out on purpose: that is Anthropic's training crawler, not a reader fetching one page.
const US = ['claude-user', 'anthropic-ai', 'claude-web']

interface Rule { allow: boolean; path: string }

export function parseRobots(text: string): Map<string, Rule[]> {
  const groups = new Map<string, Rule[]>()
  let agents: string[] = [], inRules = false
  for (const raw of text.split('\n')) {
    const m = raw.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i)
    if (!m) continue
    const [key, value] = [m[1].toLowerCase(), m[2]]
    if (key === 'user-agent') {
      if (inRules) { agents = []; inRules = false }
      agents.push(value.toLowerCase())
      if (!groups.has(value.toLowerCase())) groups.set(value.toLowerCase(), [])
    } else if (key === 'allow' || key === 'disallow') {
      inRules = true
      if (value) for (const a of agents) groups.get(a)!.push({ allow: key === 'allow', path: value })
    }
  }
  return groups
}

const matches = (rule: string, path: string) =>
  new RegExp('^' + rule.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$')).test(path)

/** The longest matching rule wins; a tie goes to allow. */
function allowed(rules: Rule[], path: string): boolean {
  const hit = rules.filter(r => matches(r.path, path)).sort((a, b) => b.path.length - a.path.length || +b.allow - +a.allow)[0]
  return hit?.allow ?? true
}

/** Returns why we may not read this path, or null if we may. */
export function blockedBy(robots: string, path: string): string | null {
  const groups = parseRobots(robots)
  for (const agent of [...US, '*']) if (groups.has(agent) && !allowed(groups.get(agent)!, path)) return agent
  return null
}
