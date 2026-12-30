import { build } from 'esbuild'

const banner = `window.__ModuleLoader__.load({
id: "dsh-sidebar-mermaid",
factory: (require) => {
var module = { exports: {} };
var exports = module.exports;
`
const footer = `\nreturn module.exports;
}
});
`

await build({
  entryPoints: ['src/entry.jsx'],
  outfile: 'client.js',
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'chrome120',
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  external: [
    'react',
    'react/jsx-runtime',
    '@deepseek-ai/dsh-client-ui-primitives/client',
  ],
  banner: { js: banner },
  footer: { js: footer },
  logLevel: 'info',
})
