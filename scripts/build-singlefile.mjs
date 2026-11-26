import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const tmpOutDir = path.resolve(rootDir, 'dist-singlefile');
const outputHtmlPath = path.resolve(rootDir, 'PodsyPro-Recipe-Wizard.html');

async function main() {
  fs.rmSync(tmpOutDir, { recursive: true, force: true });

  await build({
    root: rootDir,
    mode: 'production',
    configFile: false,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      outDir: tmpOutDir,
      emptyOutDir: true,
      copyPublicDir: false,
      cssCodeSplit: false,
      minify: true,
      rolldownOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
        },
      },
    },
  });

  const builtHtmlPath = path.join(tmpOutDir, 'index.html');
  if (!fs.existsSync(builtHtmlPath)) {
    throw new Error('Built index.html not found in temporary output directory.');
  }

  let html = fs.readFileSync(builtHtmlPath, 'utf8');

  // Collect all emitted JS and CSS assets inside dist-singlefile/assets
  const assetsDir = path.join(tmpOutDir, 'assets');
  const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));

  if (jsFiles.length !== 1) {
    throw new Error(`Expected exactly 1 single-file JS bundle, found: ${jsFiles.join(', ')}`);
  }

  let cssContent = cssFiles
    .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
    .join('\n')
    .replace(/<\/(style)/gi, '<\\/$1');

  let jsContent = fs.readFileSync(path.join(assetsDir, jsFiles[0]), 'utf8');

  // Embed referenced public image asset once on window so file:// opens offline cleanly without 5x bloat
  const parchmentPath = path.join(
    rootDir,
    'public/assets/aistudio/Mutancana__A_Royal_Ottoman_Recipe_0767319f_2K.jpg_91728d7c_2K_c4680d96.jpg'
  );
  if (fs.existsSync(parchmentPath)) {
    const b64 = fs.readFileSync(parchmentPath).toString('base64');
    const dataUri = `data:image/jpeg;base64,${b64}`;
    const targetRef =
      '/assets/aistudio/Mutancana__A_Royal_Ottoman_Recipe_0767319f_2K.jpg_91728d7c_2K_c4680d96.jpg';
    const backtickRef = '`' + targetRef + '`';
    const hasQuoted =
      jsContent.includes(`"${targetRef}"`) ||
      jsContent.includes(`'${targetRef}'`) ||
      jsContent.includes(backtickRef);
    if (hasQuoted) {
      jsContent =
        `window.__PODSYPRO_PARCHMENT_BG__="${dataUri}";\n` +
        jsContent
          .split(`"${targetRef}"`)
          .join('window.__PODSYPRO_PARCHMENT_BG__')
          .split(`'${targetRef}'`)
          .join('window.__PODSYPRO_PARCHMENT_BG__')
          .split(backtickRef)
          .join('window.__PODSYPRO_PARCHMENT_BG__')
          .split(targetRef)
          .join(dataUri);
    } else {
      jsContent = jsContent.split(targetRef).join(dataUri);
    }
    cssContent = cssContent.split(targetRef).join(dataUri);
  }

  // Prevent literal </script> inside minified strings from closing the inline HTML <script> tag
  jsContent = jsContent.replace(/<\/(script)/gi, '<\\/$1');

  // Replace external stylesheet links with inline <style>
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/?assets\/[^"']+\.css["'][^>]*>/gi,
    () => `<style>\n${cssContent}\n</style>`
  );

  // Remove Vite modulepreload / bundled script tags from <head>
  html = html.replace(
    /<link\b[^>]*rel=["']modulepreload["'][^>]*href=["']\/?assets\/[^"']+["'][^>]*>/gi,
    ''
  );
  html = html.replace(
    /<script\b[^>]*src=["']\/?assets\/[^"']+\.js["'][^>]*><\/script>/gi,
    ''
  );

  // Inject the single IIFE bundle right before </body> so #root is guaranteed mounted in DOM
  html = html.replace(
    /<\/body>/i,
    () => `<script>\n${jsContent}\n</script>\n</body>`
  );

  fs.writeFileSync(outputHtmlPath, html, 'utf8');
  fs.rmSync(tmpOutDir, { recursive: true, force: true });

  const stat = fs.statSync(outputHtmlPath);
  console.log(
    `Generated standalone single HTML: ${path.basename(outputHtmlPath)} (${(
      stat.size /
      1024 /
      1024
    ).toFixed(2)} MB)`
  );
}

main().catch((err) => {
  fs.rmSync(tmpOutDir, { recursive: true, force: true });
  console.error(err);
  process.exit(1);
});
