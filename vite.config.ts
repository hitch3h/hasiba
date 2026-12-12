import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const htmlFiles = fs
  .readdirSync(__dirname)
  .filter((file) => file.endsWith('.html'));

const input: Record<string, string> = {};
for (const file of htmlFiles) {
  const name = file.replace(/\.html$/, '');
  input[name] = path.resolve(__dirname, file);
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      {
        name: 'copy-static-hasiba-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          for (const dir of ['css', 'js']) {
            const srcDir = path.resolve(__dirname, dir);
            const destDir = path.resolve(distDir, dir);
            if (fs.existsSync(srcDir)) {
              fs.cpSync(srcDir, destDir, { recursive: true, force: true });
            }
          }

          for (const file of ['sitemap.xml', 'robots.txt', 'ads.txt']) {
            const srcFile = path.resolve(__dirname, file);
            const destFile = path.resolve(distDir, file);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, destFile);
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input,
      },
    },
    server: {
      hmr: false,
      watch: {
        ignored: ['**/dist/**', '**/public/**', '**/bun.lock'],
      },
    },
  };
});
