/**
 * Exhibit strip — orientation for the full lab, in the shared Crypto Lab layout.
 *
 * The page is long on purpose: ten exhibits after the guided demo, each of
 * which is the whole story for somebody, and then the Challenge. This is the map: one numbered cell
 * per exhibit, one row on a desktop and a grid on a phone, never a sideways
 * scroller. It marks the exhibit you are reading and carries the presenter
 * controls (lab state and reset) just below it.
 *
 * Every exhibit keeps its plain `#id` anchor, so any section can be linked
 * from a class, an article or a slide.
 */

import { el, add, clear, button } from './dom'
import { state } from './state'

export interface NavSection {
  id: string
  label: string
}

export const SECTIONS: readonly NavSection[] = [
  { id: 'tour', label: 'Guided demo' },
  { id: 'intro', label: 'Idea' },
  { id: 'revocation', label: 'Revocation' },
  { id: 'mechanism', label: 'Mechanism' },
  { id: 'membership', label: 'Membership' },
  { id: 'nonmembership', label: 'Non-membership' },
  { id: 'dynamics', label: 'Updates' },
  { id: 'compare', label: 'Comparison' },
  { id: 'forge', label: 'Attacks' },
  { id: 'setup', label: 'Setup' },
  { id: 'scope', label: 'Scope' },
  { id: 'challenge', label: 'Challenge' },
]

export function mountNav(host: HTMLElement): void {
  const nav = el('nav', { class: 'exhibit-strip', 'aria-label': 'Exhibits' })
  const list = el('ol', { role: 'list' })
  const links = new Map<string, HTMLAnchorElement>()

  SECTIONS.forEach((section, i) => {
    // The number is aria-hidden, so each link is named by its title alone.
    const a = el(
      'a',
      { class: 'exhibit-strip-item labnav-link', href: `#${section.id}` },
      el('span', { class: 'exhibit-strip-num', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }),
      ` ${section.label}`,
    )
    links.set(section.id, a)
    list.appendChild(el('li', {}, a))
  })

  const resetBtn = button(
    'Reset demo',
    () => {
      state.reset()
      document.getElementById('tour')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      // Send the guided path back to its opening beat as well.
      window.dispatchEvent(new CustomEvent('accumulator:reset-tour'))
    },
    'btn-quiet btn-small',
  )
  resetBtn.title = 'Restore the deterministic starting set, parameters and digest'

  const status = el('p', {
    class: 'labnav-status',
    role: 'status',
    'aria-live': 'polite',
    'aria-label': 'Lab state',
  })

  add(nav, list, el('div', { class: 'labnav-actions' }, status, resetBtn))
  host.appendChild(nav)

  function renderStatus(): void {
    clear(status)
    add(
      status,
      el('span', { text: `${state.labels.length} revoked` }),
      el('span', { class: 'labnav-sep', 'aria-hidden': 'true', text: '·' }),
      el('span', { text: `digest #${state.version}` }),
    )
  }
  state.subscribe(renderStatus)
  renderStatus()

  // Scroll spy. Purely an affordance — the anchors work without it.
  if ('IntersectionObserver' in window) {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        const current = SECTIONS.find((s) => visible.has(s.id))
        for (const [id, a] of links) {
          const isCurrent = current?.id === id
          a.classList.toggle('is-current', isCurrent)
          if (isCurrent) a.setAttribute('aria-current', 'true')
          else a.removeAttribute('aria-current')
        }
      },
      { rootMargin: '-120px 0px -55% 0px' },
    )
    for (const section of SECTIONS) {
      const node = document.getElementById(section.id)
      if (node) observer.observe(node)
    }
  }
}
