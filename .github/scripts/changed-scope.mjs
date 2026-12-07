// Decides whether the ci workflow may skip its Go work: true only for a pull request whose changes
// all stay inside site/ (the website has its own workflow, site.yml). Anything unclear runs the full
// tests. No dependencies: Node and git.
// Usage: node .github/scripts/changed-scope.mjs
// Environment: GITHUB_EVENT_NAME, PR_HEAD_SHA (the pull request's head commit), GITHUB_OUTPUT.
// Writes `skip=true` to GITHUB_OUTPUT only when the skip is proven, and logs why in one line.
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Returns { skip, reason } for the paths a pull request changes. A rename arrives as a deletion
// and an addition (git diff --no-renames), so both of its paths are counted.
export function decide(paths) {
  if (!Array.isArray(paths) || paths.length === 0) {
    return { skip: false, reason: 'no changed files found' }
  }
  const outside = paths.filter((p) => !p.startsWith('site/'))
  if (outside.length > 0) {
    return { skip: false, reason: `${outside.length} of ${paths.length} changed paths are outside site/ (first: ${outside[0]})` }
  }
  return { skip: true, reason: `all ${paths.length} changed paths are inside site/` }
}

// The pull request checkout is the merge of its head into the base: HEAD^1 is the base, HEAD^2 is
// the head. The diff of the two is what the pull request changes. Throws on anything unexpected.
export function changedPaths(git, headSha) {
  const parents = git(['rev-list', '--parents', '-n', '1', 'HEAD']).trim().split(' ')
  if (parents.length !== 3) throw new Error(`HEAD is not a merge commit (${parents.length - 1} parents)`)
  if (headSha && parents[2] !== headSha) throw new Error('the merge commit does not have the pull request head as its second parent')
  const out = git(['diff', '--no-renames', '--name-only', '-z', 'HEAD^1', 'HEAD'])
  return out.split('\0').filter((p) => p !== '')
}

function runGit(args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
}

function main(env) {
  let result
  if (env.GITHUB_EVENT_NAME !== 'pull_request') {
    result = { skip: false, reason: `event ${env.GITHUB_EVENT_NAME || '(unknown)'} always runs in full` }
  } else {
    try {
      result = decide(changedPaths(runGit, env.PR_HEAD_SHA))
    } catch (err) {
      result = { skip: false, reason: `could not tell what changed (${String(err.message).split('\n')[0]})` }
    }
  }
  console.log(result.skip ? `ci: SKIPPING the Go work: ${result.reason}` : `ci: running in full: ${result.reason}`)
  if (result.skip && env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, 'skip=true\n')
  return 0
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.env)
}
