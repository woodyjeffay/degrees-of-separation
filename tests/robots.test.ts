import { describe, expect, it } from 'vitest'
import { blockedBy } from '../scripts/robots.ts'

describe('robots.txt', () => {
  it('stops at a site that turns Claude away by name, even in a shared group', () =>
    expect(blockedBy('User-agent: GPTBot\nUser-agent: Claude-User\nDisallow: /\n\nUser-agent: *\nAllow: /', '/news/1')).toBe('claude-user'))
  it('stops at a site or folder closed to everyone', () => {
    expect(blockedBy('User-agent: *\nDisallow: /', '/a')).toBe('*')
    expect(blockedBy('User-agent: *\nDisallow: /search', '/search?q=x')).toBe('*')
    expect(blockedBy('User-agent: *\nDisallow: /search', '/news/1')).toBeNull()
  })
  it('lets the longest rule win and understands wildcards', () => {
    expect(blockedBy('User-agent: *\nDisallow: /a\nAllow: /a/open', '/a/open/1')).toBeNull()
    expect(blockedBy('User-agent: *\nDisallow: /*.pdf$', '/x/y.pdf')).toBe('*')
    expect(blockedBy('User-agent: *\nDisallow: /*.pdf$', '/x/y.pdf.html')).toBeNull()
  })
  it('reads an empty file, an empty Disallow and a training-crawler block as permission', () => {
    expect(blockedBy('', '/a')).toBeNull()
    expect(blockedBy('User-agent: *\nDisallow:', '/a')).toBeNull()
    expect(blockedBy('User-agent: ClaudeBot\nDisallow: /', '/a')).toBeNull()
  })
})
