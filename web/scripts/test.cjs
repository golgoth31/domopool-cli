// Bundles each test with esbuild (as the app is bundled), then runs node --test.
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const tests = readdirSync(path.join(root, 'src'), { recursive: true })
    .filter((file) => file.endsWith('.test.ts'))
    .map((file) => path.join('src', file));

const outdir = mkdtempSync(path.join(tmpdir(), 'domopool-test-'));
try {
    esbuild.buildSync({
        absWorkingDir: root,
        entryPoints: tests,
        bundle: true,
        platform: 'node',
        format: 'cjs',
        outdir,
        outbase: 'src',
        outExtension: { '.js': '.test.js' },
        nodePaths: [path.join(root, 'node_modules')],
    });
    const files = readdirSync(outdir, { recursive: true })
        .filter((file) => file.endsWith('.js'))
        .map((file) => path.join(outdir, file));
    const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
    process.exitCode = result.status ?? 1;
} finally {
    rmSync(outdir, { recursive: true, force: true });
}
