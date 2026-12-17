import { deployment, escape, renderHead } from './seo.mjs'
import { hf, github, corpus, samples, releases, articles, pillars } from './content.mjs'
import { readFileSync } from 'node:fs'
import { audioPlayer, sampleWaves } from './audio-player.mjs'
import { control, badge } from './components/static-ui.jsx'

export const snapshot = JSON.parse(readFileSync(new URL('./release-snapshot.json', import.meta.url)))
export { escape } from './seo.mjs'
export const publicSite = deployment(process.env)
export const pageMetadata = new Map()
const counts = Object.values(snapshot.models)
const number = new Intl.NumberFormat('en')
const date = new Intl.DateTimeFormat('en', {dateStyle:'medium',timeZone:'UTC'})
const nav = [['Research','/research/'],['Blog','/blog/'],['About','/about/']]
const brand = '<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>Turaco <span>Research</span></span>'
const modelPath = model => '/models/' + model.id.toLowerCase() + '/'
const modelHub = model => hf + '/' + model.id
const link = (label, href, styling = 'button secondary') => styling === 'text-link'
  ? `<a class="text-link" href="${escape(href)}">${escape(label)}</a>`
  : control(label, { href, className: styling, variant: styling.includes('primary') || styling.includes('light') ? 'default' : 'outline' })
const eyebrow = text => `<p class="eyebrow"><span aria-hidden="true"></span>${escape(text)}</p>`
const block = (name, body) => `<section class="prose-section"><h2>${escape(name)}</h2>${body}</section>`
const text = value => `<p>${escape(value)}</p>`
const statCells = metrics => `<dl class="metric-grid">${metrics.map(([value, name]) => `<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`
const links = items => `<div class="actions">${items.map(([label, href]) => link(label, href)).join('')}</div>`

function visual(type) {
  const pattern = type === 'tts'
    ? [12,26,21,49,66,34,72,93,49,24,52,79,34,67,86,52,29,53,33,12]
    : Array.from({length: 37}, (_, i) => 15 + Math.round(69 * Math.abs(Math.sin(i * 5 + 2)) * Math.abs(Math.sin(i * 0.13))))
  return `<div aria-hidden="true" class="visual visual-${type}"><div class="visual-grid"></div>${type === 'tts' || type === 'asr'
    ? `<div class="bars">${pattern.map(height => `<i style="--height:${height}%"></i>`).join('')}</div>`
    : '<div class="rings"><i></i><i></i><i></i><i></i><i></i><i></i></div>'}</div>`
}

const hubLogo = '<img class="hub-logo" alt="Hugging Face" src="/assets/huggingface.svg" width="18" height="17">'
const githubLogo = '<svg aria-hidden="true" class="github-logo" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>'

function modelsNav(path) {
  return `<details class="models-nav"><summary>Models<span class="nav-chevron" aria-hidden="true"></span></summary>
    <div class="model-menu"><div class="model-menu-list">${releases.map(model =>
      `<a href="${modelPath(model)}"${path === modelPath(model) ? ' aria-current="page"' : ''}><strong>${escape(model.name)}</strong><small>${escape(model.type)}</small></a>`
    ).join('')}</div><a class="menu-all" href="/models/"${path === '/models/' ? ' aria-current="page"' : ''}>All models <span aria-hidden="true">→</span></a></div></details>`
}

function layout(path, title, description, body, extra = '', options = {}) {
  const page = { path, title, description, name:title, cardTitle:title, category:'Research', ...options }
  if (path !== '/404.html') pageMetadata.set(path, page)
  const active = slug => path.startsWith(slug)
  return `<!doctype html>
<html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${renderHead(page,publicSite)}
<meta name="theme-color" content="#0b0c0b"><script>try { const theme = localStorage.getItem("turaco-theme"); if (theme === "light") document.documentElement.dataset.theme = theme; } catch {}</script>
<link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/assets/ui.css"><link rel="stylesheet" href="/assets/site.css"><script src="/assets/site.js" type="module"></script>${extra}</head>
<body data-page="${path === '/' ? 'home' : escape(path.split('/')[1])}"><a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="frame head">
<a class="brand" href="/" aria-label="Turaco Research home">${brand}</a>
<button class="nav-toggle" type="button" aria-controls="primary-nav" aria-expanded="false" aria-label="Open menu"><span class="menu-icon" aria-hidden="true"></span></button>
<nav id="primary-nav" aria-label="Primary">${modelsNav(path)}${nav.map(([label, slug]) => `<a href="${slug}"${active(slug) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}<a class="mobile-playground" href="/playground/"${active('/playground/') ? ' aria-current="page"' : ''}>Playground</a></nav>
<div class="header-actions">
${control('Theme', { className:'theme-button', variant:'ghost', size:'sm', 'data-theme-toggle':'', 'aria-label':'Switch to light theme', hidden:true })}
${control('Playground', { href:'/playground/', className:'header-cta', size:'sm', 'aria-current':active('/playground/') ? 'page' : undefined })}
</div>
</div></header>
<main id="main"><div class="perimeter" aria-hidden="true"><i></i><i></i></div>${body}</main>
<footer class="site-footer"><div class="frame"><div class="footer-grid"><div><a class="brand" href="/">${brand}</a></div>
<div><h2>Explore</h2><a href="/models/">Models</a><a href="/research/">Research</a><a href="/playground/">Playground</a></div>
<div><h2>Turaco</h2><a href="/about/">About</a><a href="/blog/">Blog</a></div>
<div><h2>Community</h2><a href="${github}">GitHub</a><a href="${hf}">Hugging Face</a><a href="/about/#contribute">Contribute</a></div></div>
<div class="footer-end"><span>© 2026 Turaco Research</span><a href="/privacy/">Privacy</a></div></div></footer>
</body></html>`
}

function modelCard(model, showArt = true) {
  const entry = snapshot.models[model.id]
  return `<article class="card model-card" data-type="${escape(model.type)}" data-model-card>
${showArt ? visual(model.art) : ''}<div class="card-body"><div class="card-meta"><span>${model.type}</span><time datetime="${entry.date}">${date.format(new Date(entry.date))}</time></div>
<h3><a href="${modelPath(model)}">${escape(model.name)}</a></h3><p>${escape(model.pitch)}</p>
<div class="card-foot"><span data-download-id="${model.id}" title="Hugging Face rolling 30-day downloads">${number.format(entry.downloads)} downloads</span>${link(model.demo ? model.demo[1] : 'Release details', model.demo ? model.demo[0] : modelPath(model), 'text-link')}</div></div></article>`
}

function editorialRow(title, summary, category, href) {
  return `<article class="editorial-row"><a href="${escape(href)}"><div><h3>${escape(title)}</h3><p>${escape(summary)}</p>${badge(category)}</div><span class="editorial-mark" aria-hidden="true">+</span></a></article>`
}

function articleRow(item) {
  return editorialRow(item.title, item.summary, item.category, '/blog/' + item.slug + '/')
}

function pageIntro(kicker, title, description, actions = '') {
  return `<section class="frame page-intro">${kicker ? eyebrow(kicker) : ''}<h1>${escape(title)}</h1>${description ? `<p class="lede">${escape(description)}</p>` : ''}${actions}</section>`
}

function sectionHeader(title, action = '') {
  return `<div class="section-head"><h2>${title}</h2>${action}</div>`
}

function home() {
  const total = number.format(counts.reduce((sum, item) => sum + item.downloads, 0))
  const strip = releases.map(model => modelCard(model, false)).join('')
  return layout('/', 'Turaco Research · African language models built to run offline', 'Explore open-weight speech and translation models for African languages, from Cameroon Pidgin to Ghomálá. Hear Turaco Fako speak in your browser, even offline after setup.', `
<section class="hero frame" data-motion aria-labelledby="hero-heading">
  <div class="hero-copy">
    <h1 id="hero-heading"><span class="hero-lead">African language</span> models<span class="hero-break"> </span>built to run<span class="sr-only"> offline.</span>
      <span class="hero-rotating" aria-hidden="true"><span data-device-word>offline.</span><span class="hero-cursor"></span></span>
    </h1>
    <p>From Cameroon Pidgin speech to Ghomálá translation, we train open-weight models you can download for free.</p>
    <div class="actions">${link('Explore models', '/models/', 'button primary arrow-link')}${link('Hear Cameroon Pidgin', '#demo')}</div>
    <div class="hero-stats">
      <a href="${hf}" title="Hugging Face downloads in the past 30 days · checked ${snapshot.checkedAt}">${hubLogo}<span><strong data-total>${total}</strong> downloads/mo</span></a>
      <a href="${github}" title="GitHub organization followers · checked ${snapshot.checkedAt}">${githubLogo}<span data-followers><strong>${snapshot.githubFollowers}</strong> GitHub followers</span></a>
    </div>
    ${control('Pause animation', {variant:'ghost',size:'icon-xs', 'data-motion-toggle':'', 'aria-label':'Pause headline animation', hidden:true})}
  </div>
</section>
<section class="frame latest ledger-band" aria-labelledby="latest-title">
  <div class="ledger-heading"><h2 id="latest-title">Latest releases</h2></div>
  <div class="release-strip" id="release-strip" tabindex="0" role="region" aria-label="Latest model releases">${strip}</div>
</section>
<section class="frame section ledger-band home-demo" id="demo">
  <div class="section-head"><div class="demo-heading"><h2>Hear Cameroon Pidgin</h2>${badge('Research preview')}</div>${link('Turaco Fako',hf+'/turaco-fako-tts-wes','text-link')}</div>
  <figure>${speechForm()}<figcaption class="helper">Fako’s 16 flavors can sound similar. This speech is synthetic and some words may sound unnatural.</figcaption></figure>
</section>
<section class="frame section ledger-band research-feature">
  ${sectionHeader('Inside the research',link('All research','/research/','text-link'))}
  <div class="research-tiles">
    <a href="/blog/pidgin-speech-in-the-browser/"><div class="research-illustration device-art" aria-hidden="true"><div class="phone-outline"><i></i><b></b></div><div class="watch-outline"><i></i></div></div><div><h3>How small can a voice model get?</h3><p>Turaco Nano runs in a browser with 177 MB of weights. Our next targets are phones and watches.</p></div></a>
    <a href="/blog/recognizing-cameroon-pidgin/"><div class="research-illustration error-art" aria-hidden="true"><div><i></i><span>86.92%</span></div><div><i></i><span>40.02%</span></div></div><div><h3>Recognizing Cameroon Pidgin</h3><p>Training cut word error rate from 86.92% to 40.02% on 322 held-out recordings.</p></div></a>
  </div>
</section>`, '<script src="/assets/playground.js" type="module"></script>', {cardTitle:'African language models built to run offline.',category:'Open-weight models',art:'bird'})
}

function models() {
  return layout('/models/', 'Open speech and translation models for African languages', 'Browse Turaco releases for Cameroon Pidgin speech recognition, speech synthesis, and Ghomálá translation. Find model weights, training details, evaluations, and demos.', `
${pageIntro('','Models','Speech recognition, text to speech, and translation.')}
<section id="download-stats" class="frame download-panel"><div><p class="eyebrow">${hubLogo} Hugging Face · Past 30 days</p><p><strong data-total>${number.format(counts.reduce((sum, item) => sum + item.downloads, 0))}</strong> model downloads across <span data-model-count>${counts.length}</span> public repositories</p></div><div><p data-stats-source>Snapshot from ${snapshot.checkedAt}.</p><p><a href="https://huggingface.co/docs/hub/models-download-stats">How Hugging Face counts downloads</a></p></div></section>
<section class="frame section catalog"><h2 class="sr-only">Browse releases</h2><div class="filters" hidden aria-label="Filter models"><button type="button" data-filter="All" aria-pressed="true">All models</button><button type="button" data-filter="Speech recognition" aria-pressed="false">Speech recognition</button><button type="button" data-filter="Text to speech" aria-pressed="false">Text to speech</button><button type="button" data-filter="Translation" aria-pressed="false">Translation</button><button type="button" data-filter="Language model" aria-pressed="false">Language models</button></div><p class="sr-only" aria-live="polite" data-filter-result></p>
<div class="grid three" data-catalog>${releases.map(model => modelCard(model)).join('')}</div></section>`, '', {name:'Models', cardTitle:'Models for African languages',category:'Model catalog',schemaType:'CollectionPage',art:'speech'})
}

function releasePage(model) {
  const info = snapshot.models[model.id]
  const path = modelPath(model)
  const src = modelHub(model)
  const family = model.id === 'Turaco-8B-v0.1' ? '' : text('The Turaco family develops models for low-resource and underrepresented African languages.')
  const source = link('Model card', src, 'button primary')
  return layout(path, model.name + ' · ' + model.type, model.searchDescription, `
${pageIntro(model.type,model.name,model.name + ' ' + (model.opening ?? model.pitch[0].toLowerCase() + model.pitch.slice(1)), `<div class="actions">${source}${model.demo ? link(model.demo[1], model.demo[0]) : link('Files and versions', src + '/tree/main')}</div>`)}
<div class="frame detail-layout"><article>
${model.metrics ? block('Measured results', statCells(model.metrics)) : ''}
${block('About this release', family + text(model.package))}
${model.data ? block('Data and training', text(model.data) + (model.art === 'tts' || model.art === 'asr' ? link('Common Voice 27.0 · Cameroon Pidgin', corpus, 'text-link') : '')) : ''}
${model.evaluation ? block('Evaluation and limitations', text(model.evaluation)) : ''}
${model.code ? block('Use the model', `<pre><code>${escape(model.code)}</code></pre>`) : ''}
${model.id === 'turaco-nano-tts-wes' ? block('Browser demo', text('First use downloads about 180 MB plus WebAssembly. Cached files let you run offline.') + link('Open the playground','/playground/','text-link')) : ''}
${model.license ? block('License and attribution', text('Release license: ' + model.license + '.') + `<p>${model.name} was fine-tuned from <a href="${model.upstream[1]}">${model.upstream[0]}</a>.</p>`) : ''}
</article><aside class="factbox"><h2>Release details</h2><dl><div><dt>Language</dt><dd>${model.language}</dd></div><div><dt>Published</dt><dd><time datetime="${info.date}">${date.format(new Date(info.date))}</time></dd></div><div><dt>Downloads · past 30 days</dt><dd data-download-id="${model.id}">${number.format(info.downloads)} downloads</dd></div></dl>${link('Back to models','/models/','text-link')}</aside></div>`, '', {name:model.name, cardTitle:model.name, category:model.type, model, art:model.art, parent:{name:'Models', path:'/models/'}})
}

function research() {
  const datasets = 'https://huggingface.co/datasets/turaco-research/'
  return layout('/research/', 'African language AI research and datasets', 'Explore research on Cameroon Pidgin speech, French-to-Ghomálá translation, and local inference, with links to datasets, model releases, and evaluation results.', `
${pageIntro('','Research','Experiments in speech, translation, and local inference.')}
<section class="frame editorial-list editorial-index" aria-label="Research projects">
${editorialRow('Cameroon Pidgin speech recognition','Tested on held-out recordings, including new speakers and prompts.','Speech recognition','/models/turaco-asr-wes-base/')}
${editorialRow('Cameroon Pidgin speech synthesis','A CPU model with Q8 browser weights and audio samples.','Text to speech','/models/turaco-nano-tts-wes/')}
${editorialRow('English to Cameroon Pidgin translation','Internal evaluation on cleaned MT560 sentence pairs.','Translation','/blog/evaluating-pidgin-translation/')}
${editorialRow('French to Ghomálá translation','A pilot with preliminary translation scores.','Translation','/models/turaco-mt-fr-gh/')}
</section>
<section class="frame editorial-list editorial-index">
<h2>Datasets</h2>
${editorialRow('English–Cameroon Pidgin MT560','Cleaned English and Cameroon Pidgin sentence pairs.','Hugging Face',datasets + 'Turaco-NLLB-mt-en-wes-cleaned-dataset')}
${editorialRow('Common Voice 27.0 · Cameroon Pidgin','Scripted speech for synthesis and recognition.','Mozilla Data Collective',corpus)}
${editorialRow('Turaco dataset repository','Published datasets and their terms.','Hugging Face',datasets + 'turaco-dataset')}
</section>`, '', {name:'Research',cardTitle:'African language AI research', category:'Research & datasets', schemaType:'CollectionPage',art:'bird'})
}

function blog() {
  return layout('/blog/', 'Research notes on speech and translation', 'Read how Turaco trains and evaluates Cameroon Pidgin models, measures speech recognition on new speakers, and runs speech synthesis locally in a browser.', `
${pageIntro('','Blog','Research and engineering notes.')}
<section class="frame editorial-list editorial-index" aria-label="Latest articles">${articles.map(articleRow).join('')}</section>`, '', {name:'Blog',cardTitle:'Notes from the lab',category:'Research blog',schemaType:'CollectionPage',art:'bird'})
}

function blogArticle(item) {
  return layout('/blog/' + item.slug + '/', item.title, item.searchDescription, `
${pageIntro(item.category,item.title,item.summary)}
<div class="frame detail-layout"><article>${item.sections.map(([title, detail]) => block(title, text(detail))).join('')}${links(item.links)}</article>
<aside>${link('All articles','/blog/','text-link')}</aside></div>`, '', {article:true,category:item.category,art:item.art,parent:{name:'Blog',path:'/blog/'}})
}

function about() {
  return layout('/about/', 'About Turaco Research', 'Meet the community-led initiative training lightweight models for underrepresented African languages. Learn how to contribute language expertise, evaluations, or code.', `
${pageIntro('About Turaco Research','Every language. Every device. Everyone.','We train models for African languages that AI often overlooks. Our aim is for people to use them on the devices they already own, even where a reliable connection is hard to find.')}
<div class="frame detail-layout"><article>
${pillars.map(([title,detail]) => block(title,text(detail))).join('')}
${block('Governance and stewardship',text('Our governance framework gives contributors and language communities a growing role in decisions.') + links([['Community repository',github + '/community'],['GitHub organisation',github]]))}
<section class="prose-section" id="contribute"><h2>Contribute</h2><p>Review speech or translation in a language you know, reproduce a result, or test a model on your hardware.</p>${links([['Start on GitHub',github + '/community'],['Explore release repositories',hf]])}</section>
</article></div>`, '', {cardTitle:'Every language. Every device. Everyone.',category:'About Turaco',schemaType:'AboutPage',art:'bird'})
}

function speechForm() {
  const [sentence] = samples[0]
  const file = 'fako-01.wav'
  return `<div class="speech-studio" data-playground>
    <form data-generator>
      <div class="speech-options"><label for="prompt">Write in Cameroon Pidgin</label>
      <select name="preset" aria-label="Speech model and flavor">${Array.from({length:16}, (_,i) => String(i+1).padStart(2,'0')).map(id => `<option value="fako-${id}">Fako · Flavor ${id}</option>`).join('')}<option value="nano">Nano · V1</option></select></div>
      <textarea id="prompt" name="text" rows="2" maxlength="500" required lang="wes" spellcheck="false">${escape(sentence)}</textarea>
      <div class="studio-actions">${control('Speak', {type:'submit','data-generate':'',className:'speak-button'})}${control('Cancel', {variant:'outline','data-stop':'',hidden:true})}
      <button type="button" class="next-phrase" data-example>Try another phrase <span aria-hidden="true">↻</span></button></div>
      <noscript><p>Enable JavaScript to speak your own text.</p></noscript><p class="helper">Your own text runs locally. First download ≈180 MB.</p>
      <progress max="100" value="0" aria-label="Model download" hidden></progress><p role="status" class="demo-status" data-status></p>
    </form>
    <div class="studio-listen">${audioPlayer(file, 'Cameroon Pidgin speech', {large:true})}<a class="text-link audio-download" data-save download hidden>Download WAV</a></div>
    <script type="application/json" data-samples>${JSON.stringify(samples.map(([text,file]) => ({text,file,...sampleWaves[file],fako:text===sentence ? {file:'fako-01.wav',...sampleWaves['fako-01.wav']} : undefined}))).replaceAll('<','\\u003c')}</script>
  </div>`
}

function playground() {
  return layout('/playground/','Cameroon Pidgin text-to-speech playground','Hear Turaco Fako speak Cameroon Pidgin. Play research samples, type your own sentence, and generate audio locally in your browser after the first model download.', `
${pageIntro('','Speech playground','Try Fako’s 16 flavors or compare a line with Nano V1.')}
<section class="frame" aria-label="Try Fako and Nano">${speechForm()}</section>
<section class="frame section" id="samples">${sectionHeader('Speech samples')}<div class="grid two">
${[...samples.map(([line, file]) => ['Turaco Nano',line,file]), ['Turaco CSM','I di kam na for kam.','csm-0.mp3']].map(([model, line, file]) => `<article class="card audio-card"><p class="tag">${model} · Synthetic voice</p><h3 lang="wes">“${escape(line)}”</h3>${audioPlayer(file, escape(model + ' sample, ' + line))}</article>`).join('')}</div></section>`, '<script src="/assets/playground.js" type="module"></script>', {name:'Speech playground',cardTitle:'Hear Cameroon Pidgin',category:'Speech playground',art:'tts'})
}

function privacy() {
  return layout('/privacy/','Privacy','Learn where the speech playground processes your text, how model files are cached for offline use, and what the site requests from GitHub and Hugging Face.', `
${pageIntro('','Privacy','')}
<div class="frame detail-layout"><article>
${block('On-device generation',text('Your browser processes your text locally. It downloads model files from Hugging Face and caches them and the playground for offline use when storage allows.'))}
${block('Public statistics',text('The site requests public model download counts from Hugging Face and the organization’s follower count from GitHub. Both services receive connection metadata.'))}
${block('Clear stored model files',text('Clear this site’s data in your browser settings. Local generation will need to download the model again.'))}
</article></div>`, '', {category:'Turaco Research',art:'bird'})
}

export const routes = new Map([
  ['/',home()], ['/models/',models()], ['/research/',research()],
  ['/blog/',blog()], ['/about/',about()], ['/playground/',playground()], ['/privacy/',privacy()],
  ...releases.map(model => [modelPath(model),releasePage(model)]),
  ...articles.map(item => ['/blog/' + item.slug + '/',blogArticle(item)]),
])
export const notFound = layout('/404.html','Page not found','This page could not be found.',pageIntro('404','Page not found','', `<div class="actions">${link('Back home','/','button primary')}</div>`))
