/**
 * Copies the Nitro view config that nitrogen generates into src/specs/, so
 * that src/LocationButton.tsx can import it with a path that also resolves
 * from the compiled output (bob writes lib/commonjs/ and lib/module/, one
 * level deeper than src/, and copies JSON files from src/ as they are).
 *
 * Run after `nitrogen` (see the `codegen` script).
 */
const path = require('node:path')
const fs = require('node:fs')

const name = 'MunimLocationButtonConfig.json'
fs.copyFileSync(
  path.join(__dirname, '..', 'nitrogen/generated/shared/json', name),
  path.join(__dirname, '..', 'src/specs', name)
)
console.log(`copy-view-config: src/specs/${name}`)
