import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Inlines built JS & CSS into dist/index.html so the game opens directly
      // by double-click with zero server or internet required.
      {
        name: 'inline-singlefile-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const htmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(htmlPath)) return;
          let html = fs.readFileSync(htmlPath, 'utf8');
          const inlinedScripts: string[] = [];

          // Inline stylesheets without $-pattern expansion
          const cssRegex = /<link\s+rel="stylesheet"[^>]*href="\/?([^"]+\.css)"[^>]*>/g;
          let cssMatch: RegExpExecArray | null;
          const cssReplacements: [string, string][] = [];
          while ((cssMatch = cssRegex.exec(html)) !== null) {
            const cssPath = path.join(distDir, cssMatch[1]);
            if (fs.existsSync(cssPath)) {
              const css = fs.readFileSync(cssPath, 'utf8');
              cssReplacements.push([cssMatch[0], `<style>${css}</style>`]);
            }
          }
          for (const [needle, replacement] of cssReplacements) {
            const idx = html.indexOf(needle);
            if (idx !== -1) {
              html = html.slice(0, idx) + replacement + html.slice(idx + needle.length);
            }
          }

          // Extract and inline module scripts at end of <body> without $-pattern expansion
          const jsRegex = /<script\s+type="module"[^>]*src="\/?([^"]+\.js)"[^>]*><\/script>/g;
          let jsMatch: RegExpExecArray | null;
          const jsNeedles: string[] = [];
          while ((jsMatch = jsRegex.exec(html)) !== null) {
            const jsPath = path.join(distDir, jsMatch[1]);
            if (fs.existsSync(jsPath)) {
              const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
              inlinedScripts.push(`<script type="module">${js}</script>`);
              jsNeedles.push(jsMatch[0]);
            }
          }
          for (const needle of jsNeedles) {
            const idx = html.indexOf(needle);
            if (idx !== -1) {
              html = html.slice(0, idx) + html.slice(idx + needle.length);
            }
          }
          if (inlinedScripts.length > 0) {
            const bodyEnd = html.lastIndexOf('</body>');
            if (bodyEnd !== -1) {
              html =
                html.slice(0, bodyEnd) +
                '\n' +
                inlinedScripts.join('\n') +
                '\n' +
                html.slice(bodyEnd);
            } else {
              html += '\n' + inlinedScripts.join('\n');
            }
          }
          fs.writeFileSync(htmlPath, html, 'utf8');
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
