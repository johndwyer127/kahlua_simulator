import { AnimState } from '../cat/KahluaAnimator'

export interface DebugAnimationOption {
  id: number
  label: string
  state: AnimState | null
}

export const DEBUG_ANIMATION_OPTIONS: DebugAnimationOption[] = [
  { id: 0, label: 'Auto AI', state: null },
  { id: 1, label: 'Idle Stand', state: 'idle_stand' },
  { id: 2, label: 'Idle Sit', state: 'idle_sit' },
  { id: 3, label: 'Idle Loaf', state: 'idle_loaf' },
  { id: 4, label: 'Idle Groom', state: 'idle_groom' },
  { id: 5, label: 'Idle Knead', state: 'idle_knead' },
  { id: 6, label: 'Stretching', state: 'stretching' },
  { id: 7, label: 'Walking', state: 'walking' },
  { id: 8, label: 'Zoomies', state: 'walking_zoom' },
]

export class AnimationDebugPanel {
  private root: HTMLDivElement
  private header: HTMLDivElement
  private badge: HTMLButtonElement
  private title: HTMLDivElement
  private input: HTMLInputElement
  private status: HTMLDivElement
  private body: HTMLDivElement
  private toggleButton: HTMLButtonElement
  private collapsed = false

  constructor(onSelect: (state: AnimState | null) => void) {
    this.root = document.createElement('div')
    this.root.setAttribute('data-dev-panel', 'true')
    this.root.style.position = 'fixed'
    this.root.style.top = '16px'
    this.root.style.right = '16px'
    this.root.style.zIndex = '20'
    this.root.style.width = '260px'
    this.root.style.padding = '12px'
    this.root.style.border = '1px solid rgba(255,255,255,0.2)'
    this.root.style.borderRadius = '10px'
    this.root.style.background = 'rgba(18, 18, 22, 0.82)'
    this.root.style.backdropFilter = 'blur(10px)'
    this.root.style.color = '#F4F1EA'
    this.root.style.fontFamily = 'monospace'
    this.root.style.fontSize = '12px'
    this.root.style.lineHeight = '1.45'
    this.root.style.pointerEvents = 'auto'

    this.badge = document.createElement('button')
    this.badge.type = 'button'
    this.badge.textContent = 'QA'
    this.badge.setAttribute('aria-label', 'Expand animation QA panel')
    this.badge.style.display = 'none'
    this.badge.style.width = '34px'
    this.badge.style.height = '34px'
    this.badge.style.padding = '0'
    this.badge.style.borderRadius = '999px'
    this.badge.style.border = '1px solid rgba(255,255,255,0.18)'
    this.badge.style.background = 'rgba(255,255,255,0.08)'
    this.badge.style.color = 'inherit'
    this.badge.style.fontFamily = 'inherit'
    this.badge.style.fontSize = '11px'
    this.badge.style.fontWeight = '700'
    this.badge.style.letterSpacing = '0.08em'
    this.badge.style.cursor = 'pointer'
    this.badge.style.alignItems = 'center'
    this.badge.style.justifyContent = 'center'
    this.badge.style.boxShadow = '0 6px 16px rgba(0,0,0,0.22)'

    this.title = document.createElement('div')
    this.title.textContent = 'Animation QA'
    this.title.style.fontSize = '13px'
    this.title.style.fontWeight = '700'

    this.toggleButton = document.createElement('button')
    this.toggleButton.type = 'button'
    this.toggleButton.textContent = '^'
    this.toggleButton.setAttribute('aria-expanded', 'true')
    this.toggleButton.setAttribute('aria-label', 'Collapse animation QA panel')
    this.toggleButton.style.width = '24px'
    this.toggleButton.style.height = '24px'
    this.toggleButton.style.padding = '0'
    this.toggleButton.style.borderRadius = '999px'
    this.toggleButton.style.border = '1px solid rgba(255,255,255,0.16)'
    this.toggleButton.style.background = 'rgba(255,255,255,0.08)'
    this.toggleButton.style.color = 'inherit'
    this.toggleButton.style.fontSize = '11px'
    this.toggleButton.style.fontWeight = '700'
    this.toggleButton.style.lineHeight = '1'
    this.toggleButton.style.cursor = 'pointer'

    this.header = document.createElement('div')
    this.header.style.display = 'flex'
    this.header.style.alignItems = 'center'
    this.header.style.justifyContent = 'space-between'
    this.header.style.gap = '8px'
    this.header.style.marginBottom = '8px'
    this.header.appendChild(this.title)
    this.header.appendChild(this.toggleButton)
    this.root.appendChild(this.badge)
    this.root.appendChild(this.header)

    this.body = document.createElement('div')

    const help = document.createElement('div')
    help.textContent = 'Type a number and press Enter.'
    help.style.marginBottom = '8px'
    help.style.opacity = '0.82'
    this.body.appendChild(help)

    this.input = document.createElement('input')
    this.input.type = 'number'
    this.input.min = '0'
    this.input.max = '8'
    this.input.step = '1'
    this.input.value = '0'
    this.input.setAttribute('aria-label', 'Animation number')
    this.input.style.width = '100%'
    this.input.style.boxSizing = 'border-box'
    this.input.style.marginBottom = '8px'
    this.input.style.padding = '8px 10px'
    this.input.style.borderRadius = '8px'
    this.input.style.border = '1px solid rgba(255,255,255,0.16)'
    this.input.style.background = 'rgba(255,255,255,0.08)'
    this.input.style.color = 'inherit'
    this.body.appendChild(this.input)

    this.status = document.createElement('div')
    this.status.style.marginBottom = '8px'
    this.status.style.color = '#9FE3BF'
    this.body.appendChild(this.status)

    const list = document.createElement('div')
    list.style.display = 'grid'
    list.style.gridTemplateColumns = 'auto 1fr'
    list.style.gap = '4px 8px'
    list.style.opacity = '0.92'

    for (const option of DEBUG_ANIMATION_OPTIONS) {
      const key = document.createElement('div')
      key.textContent = `${option.id}`
      key.style.color = '#9CD3FF'
      const label = document.createElement('div')
      label.textContent = option.label
      list.appendChild(key)
      list.appendChild(label)
    }

    this.body.appendChild(list)

    const applySelection = (): void => {
      const option = DEBUG_ANIMATION_OPTIONS.find((entry) => entry.id === Number(this.input.value))
      if (!option) {
        this.status.textContent = 'Unknown animation number'
        this.status.style.color = '#FFB3A7'
        return
      }

      onSelect(option.state)
      this.status.textContent = `Active: ${option.label}`
      this.status.style.color = '#9FE3BF'
    }

    this.input.addEventListener('keydown', (event) => {
      event.stopPropagation()
      if (event.key === 'Enter') applySelection()
    })
    this.input.addEventListener('keyup', (event) => event.stopPropagation())
    this.input.addEventListener('input', (event) => event.stopPropagation())
    this.input.addEventListener('click', (event) => event.stopPropagation())
    this.toggleButton.addEventListener('click', (event) => {
      event.stopPropagation()
      this.collapsed = !this.collapsed
      this.syncCollapsedState()
    })
    this.badge.addEventListener('click', (event) => {
      event.stopPropagation()
      this.collapsed = false
      this.syncCollapsedState()
    })

    this.root.addEventListener('keydown', (event) => event.stopPropagation())
    this.root.addEventListener('keyup', (event) => event.stopPropagation())
    this.root.addEventListener('click', (event) => event.stopPropagation())

    this.root.appendChild(this.body)
    document.body.appendChild(this.root)
    applySelection()
    this.syncCollapsedState()
  }

  private syncCollapsedState(): void {
    this.body.style.display = this.collapsed ? 'none' : 'block'
    this.header.style.display = this.collapsed ? 'none' : 'flex'
    this.badge.style.display = this.collapsed ? 'flex' : 'none'
    this.root.style.width = this.collapsed ? '34px' : '260px'
    this.root.style.padding = this.collapsed ? '0' : '12px'
    this.root.style.borderRadius = this.collapsed ? '999px' : '10px'
    this.root.style.background = this.collapsed ? 'rgba(18, 18, 22, 0.68)' : 'rgba(18, 18, 22, 0.82)'
    this.root.style.border = this.collapsed
      ? '1px solid rgba(255,255,255,0.14)'
      : '1px solid rgba(255,255,255,0.2)'
    this.toggleButton.textContent = this.collapsed ? 'v' : '^'
    this.toggleButton.setAttribute('aria-expanded', this.collapsed ? 'false' : 'true')
    this.toggleButton.setAttribute(
      'aria-label',
      this.collapsed ? 'Expand animation QA panel' : 'Collapse animation QA panel',
    )
  }
}
