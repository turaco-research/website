import { fetchPublicModels } from './hub.js'

document.documentElement.classList.add('has-js')
const menu = document.querySelector('.nav-toggle')
const nav = document.getElementById('primary-nav')
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  nav.classList.toggle('open', open)
  if (!open) closeModels()
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'))
const modelNavigation = nav.querySelector('.models-nav')
const modelTrigger = modelNavigation.querySelector('summary')
const hoverMenu = matchMedia('(min-width: 761px) and (hover: hover)')
let closeTimer
let hoverOpened = false
function closeModels() {
  clearTimeout(closeTimer)
  hoverOpened = false
  modelNavigation.open = false
}
modelNavigation.addEventListener('pointerenter', event => {
  if (!hoverMenu.matches || event.pointerType === 'touch') return
  clearTimeout(closeTimer)
  if (!modelNavigation.open) {
    modelNavigation.open = true
    hoverOpened = true
  }
})
modelNavigation.addEventListener('pointerleave', () => {
  if (!hoverMenu.matches) return
  closeTimer = setTimeout(() => {
    if (!modelNavigation.contains(document.activeElement)) closeModels()
  }, 140)
})
modelTrigger.addEventListener('click', event => {
  if (hoverOpened && event.detail > 0) {
    event.preventDefault()
    hoverOpened = false
  }
})
modelNavigation.addEventListener('focusout', event => {
  // WebKit can blur the summary without a focus target before dispatching a link tap.
  if (event.relatedTarget && !modelNavigation.contains(event.relatedTarget)) closeModels()
})
document.addEventListener('pointerdown', event => {
  if (!modelNavigation.contains(event.target)) closeModels()
  if (nav.classList.contains('open') && !event.target.closest('.site-header')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  if (modelNavigation.open) {
    closeModels()
    modelTrigger.focus()
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false)
    menu.focus()
  }
})
nav.addEventListener('click', event => {
  if (nav.classList.contains('open') && event.target.closest('a')) setMenu(false)
})
document.querySelector('.site-header').addEventListener('focusout', event => {
  if (nav.classList.contains('open') && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false)
})
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false))
window.addEventListener('pageshow', event => { if (event.persisted) setMenu(false) })
window.addEventListener('hashchange', () => { if (nav.classList.contains('open')) setMenu(false) })

const filters = document.querySelector('.filters')
const catalog = document.querySelector('[data-catalog]')
const buttons = [...document.querySelectorAll('[data-filter]')]
const catalogHash = { 'All': '', 'Speech recognition': 'speech-recognition', 'Text to speech': 'text-to-speech', 'Translation': 'translation', 'Language model': 'language-model' }
function filter(type) {
  let visible = 0
  for (const card of catalog.querySelectorAll('[data-model-card]')) {
    card.hidden = type !== 'All' && type !== card.dataset.type
    if (!card.hidden) visible++
  }
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === type))
  document.querySelector('[data-filter-result]').textContent = `${visible} model${visible === 1 ? '' : 's'} shown.`
}
function filterFromHash() {
  filter(Object.keys(catalogHash).find(key => catalogHash[key] === location.hash.slice(1)) ?? 'All')
}
if (filters) {
  filters.hidden = false
  filterFromHash()
  addEventListener('hashchange', filterFromHash)
  for (const button of buttons) button.addEventListener('click', () => {
    const hash = catalogHash[button.dataset.filter]
    history.replaceState(null, '', location.pathname + (hash ? '#' + hash : ''))
    filter(button.dataset.filter)
  })
}

const statNodes = document.querySelectorAll('[data-total], [data-model-count], [data-download-id]')
const formatter = new Intl.NumberFormat('en')
function appendNewModel(id, model) {
  const card = document.createElement('article')
  card.className = 'card model-card'
  card.dataset.modelCard = ''
  card.dataset.type = ({'automatic-speech-recognition':'Speech recognition','text-to-speech':'Text to speech',translation:'Translation','text-generation':'Language model'})[model.pipeline_tag] || 'Other'
  const body = document.createElement('div')
  body.className = 'card-body'
  const title = document.createElement('h3')
  const link = document.createElement('a')
  link.textContent = id
  link.href = 'https://huggingface.co/' + model.id
  title.append(link)
  const detail = document.createElement('p')
  detail.textContent = card.dataset.type === 'Other' ? 'Public model repository' : card.dataset.type
  const foot = document.createElement('div')
  foot.className = 'card-foot'
  foot.textContent = formatter.format(model.downloads) + ' downloads'
  body.append(title, detail, foot)
  card.append(body)
  catalog.append(card)
}

if (statNodes.length) {
  fetchPublicModels(fetch, AbortSignal.timeout(7000)).then(models => {
    const total = [...models.values()].reduce((sum, item) => sum + item.downloads, 0)
    const catalogIds = new Set()
    for (const node of statNodes) {
      if ('total' in node.dataset) {
        node.textContent = formatter.format(total)
        if (node.closest('a')) node.closest('a').title = 'Hugging Face downloads in the past 30 days'
      }
      if ('modelCount' in node.dataset) node.textContent = formatter.format(models.size)
      if (node.dataset.downloadId) {
        const id = node.dataset.downloadId
        catalogIds.add(id)
        node.textContent = models.has(id) ? formatter.format(models.get(id).downloads) + ' downloads' : 'Count unavailable'
      }
    }
    const source = document.querySelector('[data-stats-source]')
    if (source) source.textContent = 'Live from Hugging Face.'
    if (catalog) {
      for (const [id, model] of models) if (!catalogIds.has(id)) appendNewModel(id, model)
      filterFromHash()
    }
  }).catch(() => {
    const source = document.querySelector('[data-stats-source]')
    if (source) source.append(' Live counts unavailable.')
  })
}

const followers = document.querySelector('[data-followers]')
if (followers) {
  fetch('https://api.github.com/orgs/turaco-research', { credentials:'omit', signal:AbortSignal.timeout(6000) })
    .then(async response => {
      if (!response.ok) return
      const org = await response.json()
      if (org.login !== 'turaco-research' || !Number.isSafeInteger(org.followers) || org.followers < 0) return
      followers.closest('a').title = 'Turaco Research on GitHub'
      followers.querySelector('strong').textContent = formatter.format(org.followers)
      followers.lastChild.textContent = org.followers === 1 ? ' GitHub follower' : ' GitHub followers'
    }).catch(() => { /* Keep the verified count when GitHub is unavailable. */ })
}

const themeButton = document.querySelector('[data-theme-toggle]')
const themeColors = { dark:'#0b0c0b', light:'#fafbf8' }
function displayTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name=theme-color]').content = themeColors[theme]
  const target = theme === 'dark' ? 'Light' : 'Dark'
  themeButton.textContent = target
  themeButton.setAttribute('aria-label', 'Switch to ' + target.toLowerCase() + ' theme')
}
themeButton.hidden = false
displayTheme(document.documentElement.dataset.theme)
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  displayTheme(theme)
  try { localStorage.setItem('turaco-theme', theme) } catch { /* The current page still reflects the choice. */ }
})

const motion = document.querySelector('[data-motion]')
if (motion) {
  const word = motion.querySelector('[data-device-word]')
  const toggle = motion.querySelector('[data-motion-toggle]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const phrases = [word.textContent, 'on your device.', 'in your browser.']
  let index = 0
  let length = phrases[0].length
  let deleting = true
  let timer
  let paused = false

  function typeNext() {
    if (deleting && length === 0) {
      index = (index + 1) % phrases.length
      deleting = false
    }
    length += deleting ? -1 : 1
    word.textContent = phrases[index].slice(0, length)
    if (!deleting && length === phrases[index].length) {
      deleting = true
      timer = setTimeout(typeNext, 2700)
    } else {
      timer = setTimeout(typeNext, deleting ? 40 : 67)
    }
  }

  function updateMotion() {
    clearTimeout(timer)
    toggle.hidden = reduced.matches
    motion.dataset.paused = String(paused || reduced.matches || document.hidden)
    toggle.setAttribute('aria-label', paused ? 'Play headline animation' : 'Pause headline animation')
    toggle.title = toggle.getAttribute('aria-label')
    toggle.dataset.play = String(paused)
    if (reduced.matches) index = 0
    if (paused || reduced.matches) {
      length = phrases[index].length
      deleting = true
      word.textContent = phrases[index]
    }
    if (!paused && !reduced.matches && !document.hidden) timer = setTimeout(typeNext, 2400)
  }
  reduced.addEventListener('change', updateMotion)
  document.addEventListener('visibilitychange', updateMotion)
  toggle.addEventListener('click', () => { paused = !paused; updateMotion() })
  updateMotion()
}

const strip = document.getElementById('release-strip')
if (strip) {
  let drag
  let suppressClick = false
  strip.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    suppressClick = false
    drag = { start:event.clientX, left:strip.scrollLeft, id:event.pointerId }
  })
  strip.addEventListener('dragstart', event => event.preventDefault())
  strip.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return
    const distance = event.clientX - drag.start
    if (!suppressClick && Math.abs(distance) < 6) return
    suppressClick = true
    strip.classList.add('dragging')
    strip.setPointerCapture(event.pointerId)
    strip.scrollLeft = drag.left - distance
  })
  function endDrag() {
    drag = undefined
    strip.classList.remove('dragging')
  }
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
  strip.addEventListener('click', event => {
    if (suppressClick && event.detail) { event.preventDefault(); suppressClick = false }
  }, true)
  strip.addEventListener('keydown', event => {
    if (event.target !== strip || !['ArrowLeft','ArrowRight'].includes(event.key)) return
    event.preventDefault()
    strip.scrollBy({left:(event.key === 'ArrowRight' ? 1 : -1) * strip.firstElementChild.offsetWidth})
  })
}
