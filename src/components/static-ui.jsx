import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, buttonVariants } from './ui/button'
import { Badge } from './ui/badge'

export function control(label, { href, ...props } = {}) {
  if (href !== undefined) {
    const { className, size, variant, ...attributes } = props
    return renderToStaticMarkup(<a {...attributes} href={href} className={buttonVariants({ variant, size, className })}>{label}</a>)
  }
  return renderToStaticMarkup(<Button type="button" {...props}>{label}</Button>)
}

export function badge(label, props = {}) {
  return renderToStaticMarkup(<Badge variant="outline" {...props}>{label}</Badge>)
}
