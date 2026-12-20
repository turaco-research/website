export const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])

export const modelPath = model => '/models/' + model.id.toLowerCase() + '/'

function visual(type) {
  const pattern = type === 'tts'
    ? [12,26,21,49,66,34,72,93,49,24,52,79,34,67,86,52,29,53,33,12]
    : Array.from({length: 37}, (_, i) => 15 + Math.round(69 * Math.abs(Math.sin(i * 5 + 2)) * Math.abs(Math.sin(i * 0.13))))
  return `<div aria-hidden="true" class="visual visual-${escape(type)}"><div class="visual-grid"></div>${type === 'tts' || type === 'asr'
    ? `<div class="bars">${pattern.map(height => `<i style="--height:${height}%"></i>`).join('')}</div>`
    : '<div class="rings"><i></i><i></i><i></i><i></i><i></i><i></i></div>'}</div>`
}

const date = new Intl.DateTimeFormat('en', {dateStyle:'medium',timeZone:'UTC'})
const number = new Intl.NumberFormat('en')

export function modelMenuLink(model, path) {
  const href = model.href ?? modelPath(model)
  return `<a data-model-id="${escape(model.id)}" href="${escape(href)}"${path === href ? ' aria-current="page"' : ''}><strong>${escape(model.name)}</strong><small>${escape(model.type)}</small></a>`
}

export function modelCard(model, showArt = true) {
  const href = model.href ?? modelPath(model)
  const [action, label] = model.demo ?? [href, model.href ? 'Hugging Face' : 'Release details']
  const published = model.date ? `<time datetime="${escape(model.date)}">${date.format(new Date(model.date))}</time>` : ''
  return `<article class="card model-card" data-type="${escape(model.type)}" data-model-card data-model-id="${escape(model.id)}">
${showArt ? visual(model.art) : ''}<div class="card-body"><div class="card-meta"><span>${escape(model.type)}</span>${published}</div>
<h3><a href="${escape(href)}">${escape(model.name)}</a></h3><p>${escape(model.pitch)}</p>
<div class="card-foot"><span data-download-id="${escape(model.id)}" title="Hugging Face rolling 30-day downloads">${number.format(model.downloads)} downloads</span><a class="text-link" href="${escape(action)}">${escape(label)}</a></div></div></article>`
}
