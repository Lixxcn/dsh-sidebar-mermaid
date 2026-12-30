import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FenceCodeBlock,
  FenceMathBlock,
  MarkdownDelegateProvider,
  MarkdownText,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import mermaid from 'mermaid'

const NS = 'documentMermaid'
const MARKDOWN_ID = 'dsh-sidebar-mermaid/markdown'
const FRONTMATTER = /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)??(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/u

let diagramSequence = 0
let mermaidConfigured = false

function ensureMermaid() {
  if (mermaidConfigured) return
  mermaidConfigured = true
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'neutral',
  })
}

function splitFrontmatter(text) {
  const match = FRONTMATTER.exec(text)
  if (match === null) return undefined
  return { source: match[1] ?? '', body: text.slice(match[0].length) }
}

function isAbsolutePath(path) {
  return path.startsWith('/') || /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
}

function fileMediaUrl(base, path) {
  if ((!/^https?:/u.test(base) && !base.startsWith('dsh-app://app/')) || !isAbsolutePath(path)
    || /^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
}

function directoryOf(path) {
  const trimmed = path.replace(/[/\\]+$/, '')
  if (trimmed === '') return ''
  return trimmed.slice(0, Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1)
}

function markdownImageUrl(base, documentPath, destination) {
  const suffix = destination.search(/[?#]/u)
  let path
  try {
    path = decodeURIComponent(suffix === -1 ? destination : destination.slice(0, suffix))
  } catch {
    return undefined
  }
  if (path.length === 0) return undefined
  const windowsDrive = /^[a-z]:[/\\]/iu.test(path)
  if (!windowsDrive && /^[a-z][a-z\d+.-]*:/iu.test(path)) return undefined
  if (!isAbsolutePath(path)) {
    if (documentPath === undefined) return undefined
    path = directoryOf(documentPath) + path
  }
  return fileMediaUrl(base, path)
}

const styles = {
  document: {
    minWidth: 0,
    padding: '10px 12px',
    fontFamily: 'var(--dsw-font, inherit)',
    whiteSpace: 'normal',
  },
  frontmatter: {
    margin: '0 0 16px',
    padding: '10px 12px',
    border: '0.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.25))',
    borderRadius: 'var(--dsw-radius-md, 8px)',
    background: 'var(--dsw-alias-bg-layer-1, transparent)',
    font: 'var(--dsw-font-markdown-small, inherit)',
    color: 'var(--dsw-alias-label-primary, inherit)',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
  frontmatterSource: {
    margin: 0,
    fontFamily: 'var(--ds-font-family-code, ui-monospace, monospace)',
    whiteSpace: 'inherit',
  },
  mermaidBlock: {
    margin: '12px 0',
    padding: '12px',
    borderRadius: 'var(--dsw-radius-md, 8px)',
    border: '0.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.25))',
    background: '#ffffff',
    overflowX: 'auto',
  },
  mermaidSvg: {
    display: 'block',
    margin: '0 auto',
    maxWidth: '100%',
    height: 'auto',
  },
  mermaidSource: {
    margin: 0,
    fontFamily: 'var(--ds-font-family-code, ui-monospace, monospace)',
    fontSize: '12px',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    color: '#1f2328',
  },
  mermaidStatus: {
    margin: '0 0 8px',
    font: 'var(--dsw-font-markdown-small, inherit)',
    color: 'var(--dsw-alias-label-secondary, #57606a)',
  },
  mermaidError: {
    margin: '0 0 8px',
    font: 'var(--dsw-font-markdown-small, inherit)',
    color: 'var(--dsw-alias-label-danger, #b42318)',
  },
}

function MermaidBlock({ code, streaming, t }) {
  const [state, setState] = useState({ status: 'idle', svg: '', error: '', code: '' })

  useEffect(() => {
    if (streaming) return undefined
    let cancelled = false
    const id = `dsh-mermaid-${++diagramSequence}`
    setState(previous => (previous.status === 'done' && previous.code === code
      ? previous
      : { status: 'rendering', svg: '', error: '', code }))
    ;(async () => {
      try {
        ensureMermaid()
        const result = await mermaid.render(id, code)
        if (!cancelled) setState({ status: 'done', svg: result.svg, error: '', code })
      } catch (error) {
        const stray = document.getElementById(`d${id}`)
        if (stray) stray.remove()
        if (!cancelled) {
          setState({
            status: 'error',
            svg: '',
            error: error instanceof Error ? error.message : String(error),
            code,
          })
        }
      }
    })()
    return () => { cancelled = true }
  }, [code, streaming])

  if (streaming || state.status === 'rendering' || state.status === 'idle') {
    return (
      <div style={styles.mermaidBlock} data-dsh-mermaid="loading">
        <p style={styles.mermaidStatus}>{t('mermaid.loading')}</p>
        <pre style={styles.mermaidSource}><code>{code}</code></pre>
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div style={styles.mermaidBlock} data-dsh-mermaid="error">
        <p style={styles.mermaidError}>{t('mermaid.error')}: {state.error}</p>
        <pre style={styles.mermaidSource}><code>{code}</code></pre>
      </div>
    )
  }
  return (
    <div
      style={styles.mermaidBlock}
      data-dsh-mermaid="rendered"
      // Mermaid returns a sanitized SVG document string under securityLevel 'strict'.
      dangerouslySetInnerHTML={{ __html: state.svg }}
    />
  )
}

function MermaidMarkdownBody({ content, resourceAddress, useResource, t }) {
  const absolutePath = useResource(resourceAddress)?.value?.absolutePath
  const pathImages = useMemo(() => ({
    resolve: value => markdownImageUrl(document.baseURI, absolutePath, value),
  }), [absolutePath])

  const labels = useMemo(() => ({
    code: {
      copyLabel: t('code.copy'),
      copiedLabel: t('code.copied'),
      toolbarLabels: {
        codeLabel: t('codeBlock.title'),
        wrapLabel: t('codeBlock.wrap'),
        unwrapLabel: t('codeBlock.unwrap'),
      },
    },
    footnotes: t('footnotes'),
  }), [t])

  const renderCode = useCallback((fence) => {
    if (fence.lang === 'mermaid') {
      return <MermaidBlock code={fence.code} streaming={fence.streaming} t={t} />
    }
    if (!fence.streaming && fence.lang === 'math') {
      return <FenceMathBlock code={fence.code} />
    }
    return (
      <FenceCodeBlock
        lang={fence.lang}
        code={fence.code}
        streaming={fence.streaming}
        labels={labels.code}
      />
    )
  }, [labels, t])

  const text = content.kind === 'text' ? content.text : ''
  const split = useMemo(() => splitFrontmatter(text), [text])
  if (content.kind !== 'text') return null

  return (
    <div style={styles.document} data-document-markdown>
      {split === undefined || split.source.trim() === '' ? null : (
        <div style={styles.frontmatter} data-document-frontmatter>
          <pre style={styles.frontmatterSource}>{split.source}</pre>
        </div>
      )}
      <MarkdownDelegateProvider renderCode={renderCode}>
        <MarkdownText
          text={split?.body ?? text}
          streaming={!content.eof}
          labels={labels}
          pathImages={pathImages}
        />
      </MarkdownDelegateProvider>
    </div>
  )
}

function apply(ctx) {
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, {
    zh: {
      'viewer.label': 'Markdown (Mermaid)',
      'code.copy': '复制',
      'code.copied': '已复制',
      'footnotes': '脚注',
      'codeBlock.title': '代码',
      'codeBlock.wrap': '自动换行',
      'codeBlock.unwrap': '取消换行',
      'mermaid.loading': '正在渲染 Mermaid 图表…',
      'mermaid.error': 'Mermaid 图表渲染失败',
    },
    en: {
      'viewer.label': 'Markdown (Mermaid)',
      'code.copy': 'Copy',
      'code.copied': 'Copied',
      'footnotes': 'Footnotes',
      'codeBlock.title': 'Code',
      'codeBlock.wrap': 'Wrap',
      'codeBlock.unwrap': 'Unwrap',
      'mermaid.loading': 'Rendering Mermaid diagram…',
      'mermaid.error': 'Mermaid diagram failed to render',
    },
  }), 'dsh-mermaid: locale')
  ctx.effect(() => ctx.documentPreviews.register({
    id: MARKDOWN_ID,
    extensions: ['md', 'markdown'],
    priority: 'extension',
    title: () => t('viewer.label'),
    loading: 'text-pages',
    wrap: false,
  }), 'dsh-mermaid: markdown definition')
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register(
    { name: 'sidebar.right.tab.document', key: MARKDOWN_ID, locale: NS },
    MermaidMarkdownBody,
  )), 'dsh-mermaid: markdown body')
}

export { apply, NS, MARKDOWN_ID }
export const inject = ['slots', 'locale', 'documentPreviews']
