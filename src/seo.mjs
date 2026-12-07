import { github, hf } from './content.mjs'

const brand = 'Turaco Research'
export const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])

export function deployment(env) {
  const host = env.SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL
  if (!host) return { origin:null, indexable:false }
  const url = new URL(host.includes('://') ? host : 'https://' + host)
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('Use an HTTPS site origin without a path for the public website URL.')
  }
  return { origin:url.origin, indexable:!env.VERCEL_ENV || env.VERCEL_ENV === 'production' }
}

export function previewPath(path) {
  return '/share/' + (path.split('/').filter(Boolean).join('--') || 'home') + '.jpg'
}

function structuredData(page, origin) {
  const url = origin + page.path
  const site = { '@id':origin + '/#website' }
  const org = { '@id':origin + '/#organization' }
  const image = origin + previewPath(page.path)
  const graph = [
    { '@type':'ResearchOrganization', ...org, name:brand, url:origin + '/', sameAs:[hf, github] },
    { '@type':'WebSite', ...site, name:brand, url:origin + '/', publisher:org, inLanguage:'en' },
  ]
  const node = {
    '@type':page.schemaType || 'WebPage', '@id':url + '#page', url, name:page.title, description:page.description,
    inLanguage:'en', isPartOf:site, publisher:org, image,
  }
  if (page.path !== '/') {
    const crumbs = [{name:brand, item:origin + '/'}]
    if (page.parent) crumbs.push({name:page.parent.name, item:origin + page.parent.path})
    crumbs.push({name:page.name, item:url})
    node.breadcrumb = { '@id':url + '#breadcrumbs' }
    graph.push({ '@type':'BreadcrumbList', ...node.breadcrumb, itemListElement:crumbs.map((crumb,i) => ({'@type':'ListItem',position:i+1,...crumb})) })
  }
  if (page.article) {
    node.mainEntity = { '@id':url + '#article' }
    graph.push({ '@type':'BlogPosting', ...node.mainEntity, headline:page.name, description:page.description,
      author:org, publisher:org, image, inLanguage:'en', articleSection:page.category, mainEntityOfPage:{'@id':node['@id']} })
  } else if (page.model) {
    node.mainEntity = { '@id':url + '#model' }
    graph.push({ '@type':'CreativeWork', ...node.mainEntity, name:page.model.name, description:page.model.pitch,
      creator:org, genre:page.model.type, url:hf + '/' + page.model.id, mainEntityOfPage:{'@id':node['@id']} })
  }
  return JSON.stringify({'@context':'https://schema.org','@graph':[...graph,node]}).replaceAll('<','\\u003c')
}

export function renderHead(page, site) {
  const meta = (attribute, key, value) => `<meta ${attribute}="${key}" content="${escape(value)}">`
  const title = page.title.includes(brand) ? page.title : page.title + ' · ' + brand
  const head = [`<title>${escape(title)}</title>`, meta('name','description',page.description)]
  if (page.path === '/404.html') return [...head, meta('name','robots','noindex, follow')].join('\n')
  const url = site.origin && site.origin + page.path
  const image = (site.origin || '') + previewPath(page.path)
  const alt = `${brand} — ${page.cardTitle}`
  head.push(meta('name','robots',site.indexable ? 'max-image-preview:large' : 'noindex, follow'))
  if (url) head.push(`<link rel="canonical" href="${escape(url)}">`, meta('property','og:url',url))
  for (const [key,value] of Object.entries({
    type:page.article ? 'article' : 'website', site_name:brand, title:page.title, description:page.description,
    image, 'image:type':'image/jpeg', 'image:width':'1200', 'image:height':'630', 'image:alt':alt,
  })) head.push(meta('property','og:' + key,value))
  for (const [key,value] of Object.entries({card:'summary_large_image',title:page.title,description:page.description,image,'image:alt':alt})) {
    head.push(meta('name','twitter:' + key,value))
  }
  if (url) head.push(`<script type="application/ld+json">${structuredData(page,site.origin)}</script>`)
  return head.join('\n')
}

export function sitemap(paths, origin) {
  const items = Array.from(paths, path => `  <url><loc>${escape(origin + path)}</loc></url>`)
  return ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...items,'</urlset>',''].join('\n')
}
