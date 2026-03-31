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
  private input: HTMLInputElement
  private status: HTMLDivElement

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

    const title = document.createElement('div')
    title.textContent = 'Animation QA'
    title.style.fontSize = '13px'
    title.style.fontWeight = '700'
    title.style.marginBottom = '8px'
    this.root.appendChild(title)

    const help = document.createElement('div')
    help.textContent = 'Type a number and press Enter.'
    help.style.marginBottom = '8px'
    help.style.opacity = '0.82'
    this.root.appendChild(help)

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
    this.root.appendChild(this.input)

    this.status = document.createElement('div')
    this.status.style.marginBottom = '8px'
    this.status.style.color = '#9FE3BF'
    this.root.appendChild(this.status)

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

    this.root.appendChild(list)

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

    this.root.addEventListener('keydown', (event) => event.stopPropagation())
    this.root.addEventListener('keyup', (event) => event.stopPropagation())
    this.root.addEventListener('click', (event) => event.stopPropagation())

    document.body.appendChild(this.root)
    applySelection()
  }
}
