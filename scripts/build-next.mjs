#!/usr/bin/env node
/**
 * Production build entrypoint.
 *
 * Next's webpack build peaks near the Sites build machine's memory ceiling, so
 * a build that is already up to date is reused instead of being repeated. The
 * check compares the last build marker with every tracked source file, so any
 * code, config or schema change still triggers a fresh build.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const buildMarker = path.join(root, '.next', 'BUILD_ID')
const trackedPaths = ['src', 'next.config.ts', 'package.json', 'tsconfig.json']

function newestMtime(target) {
  if (!existsSync(target)) {
    return 0
  }

  const stats = statSync(target)

  if (!stats.isDirectory()) {
    return stats.mtimeMs
  }

  return readdirSync(target, { withFileTypes: true }).reduce(
    (newest, entry) => Math.max(newest, newestMtime(path.join(target, entry.name))),
    stats.mtimeMs,
  )
}

const newestSource = trackedPaths.reduce(
  (newest, trackedPath) => Math.max(newest, newestMtime(path.join(root, trackedPath))),
  0,
)

if (existsSync(buildMarker) && statSync(buildMarker).mtimeMs >= newestSource) {
  console.log('Reusing the existing .next build: no tracked source changed since it was produced.')
  process.exit(0)
}

execFileSync(process.execPath, ['node_modules/payload/bin.js', 'build', '--webpack'], {
  cwd: root,
  env: {
    ...process.env,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --no-deprecation --max-old-space-size=3072`,
  },
  stdio: 'inherit',
})
