const { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const buildDir = path.join(root, 'build');

const cssInjectPlugin = {
    name: 'css-inject',
    setup(build) {
        build.onLoad({ filter: /\.css$/ }, (args) => {
            const css = esbuild.transformSync(readFileSync(args.path, 'utf8'), {
                loader: 'css',
                minify: true,
            }).code;
            return {
                contents: `(() => { const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.appendChild(style); })();`,
                loader: 'js',
            };
        });
    },
};

async function main() {
    rmSync(buildDir, { recursive: true, force: true });
    mkdirSync(buildDir, { recursive: true });

    await esbuild.build({
        absWorkingDir: root,
        entryPoints: ['src/app.ts'],
        bundle: true,
        minify: true,
        format: 'iife',
        target: 'es2020',
        outfile: 'build/bundle.js',
        alias: {
            'google-protobuf': path.join(root, 'src/lib/jspb.js'),
        },
        plugins: [cssInjectPlugin],
        legalComments: 'none',
    });

    cpSync(path.join(root, 'public/favicon.ico'), path.join(buildDir, 'favicon.ico'));
    cpSync(path.join(root, 'public/robots.txt'), path.join(buildDir, 'robots.txt'));

    const html = readFileSync(path.join(root, 'public/index.html'), 'utf8')
        .replace('</head>', '    <script defer src="/bundle.js"></script>\n  </head>');
    writeFileSync(path.join(buildDir, 'index.html'), html);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
