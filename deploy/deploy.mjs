import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const config = read(join(root, 'deploy/deploy.config.json'))
const slug = config.slug
const env = process.env
const branch = env.DEPLOY_BRANCH || config.branch
const ref = 'refs/heads/' + branch
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const source = git(root, 'rev-parse', 'HEAD')
const remote = env.DEPLOY_REPO_URL || git(root, 'remote', 'get-url', '--push', 'origin')
if (!branch.startsWith('deploy/') || git(root, 'check-ref-format', '--branch', branch) !== branch)
    throw Error('Expected deploy/<branch>')
const notify = env.AUTO_DEPLOY_WEBHOOK === 'true'
if (notify && (!env.DEPLOY_WEBHOOK_SECRET || new URL(env.DEPLOY_WEBHOOK_URL).protocol !== 'https:'))
    throw Error('Configure HTTPS webhook URL and secret before deploying')

const dist = resolve(root, 'dist')
execFileSync(process.execPath, [env.npm_execpath, 'run', 'build', '--', '--emptyOutDir'], {
    cwd: root, stdio: 'inherit',
})
const widget = read(join(dist, 'widget.json'))
const manifest = read(join(dist, 'manifest.webmanifest'))
const mount = '/apps/' + slug + '/'
if (widget.slug !== slug || widget.entry !== 'index.html' || widget.mount !== mount ||
    widget.schema_version !== 1 || widget.api !== 'elfas-platform-v1' ||
    manifest.scope !== mount || manifest.start_url !== mount ||
    (widget.embed !== undefined && widget.embed !== 'embed.js')) throw Error('Invalid PWA manifest')
for (const file of ['index.html', 'sw.js', ...(widget.embed ? ['embed.js', 'manifest.json'] : [])]) {
    if (!statSync(join(dist, file)).size) throw Error('Empty ' + file)
}
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (entry.isSymbolicLink() || /^(\.git|\.env.*|node_modules|.*\.(php|pem|key))$/i.test(entry.name))
        throw Error('Unexpected artifact: ' + entry.name)
}
const temp = mkdtempSync(join(tmpdir(), 'elfas-' + slug + '-'))
try {
    cpSync(dist, temp, { recursive: true })
    git(temp, 'init', '-q')
    git(temp, 'config', 'core.autocrlf', 'false')
    git(temp, 'add', '-f', '.')
    const tree = git(temp, 'write-tree')
    const parents = []
    if (git(temp, 'ls-remote', '--heads', '--', remote, ref)) {
        git(temp, 'fetch', '--depth=1', '--no-tags', '--', remote, ref)
        parents.push('-p', git(temp, 'rev-parse', 'FETCH_HEAD'))
    }
    const sha = git(temp, '-c', 'user.name=Elfas Build', '-c', 'user.email=build@elfas.invalid',
        'commit-tree', tree, ...parents, '-m', 'build(' + slug + '): ' + source)
    git(temp, 'push', '--', remote, sha + ':' + ref)
    console.log('Published', slug, branch, sha)
} finally {
    rmSync(temp, { recursive: true, force: true })
}
if (notify) {
    const response = await fetch(env.DEPLOY_WEBHOOK_URL, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
        headers: { Authorization: 'Bearer ' + env.DEPLOY_WEBHOOK_SECRET, 'Content-Type': 'application/json' },
        body: JSON.stringify({ branch }),
    })
    if (!response.ok || (await response.json()).status !== 'success')
        throw Error('Branch published, webhook failed: HTTP ' + response.status)
    console.log('Webhook succeeded')
}
