/**
* Points the generated Android OnLoad.cpp at HybridMunimLocation's own package
* (`com.munimlocation`) instead of nitrogen's `com.margelo.nitro.munimlocation`.
* Run after `nitrogen` (see the `codegen` script).
*/
const path = require('node:path')
const { writeFile, readFile } = require('node:fs/promises')




const androidWorkaround = async () => {
 const androidOnLoadFile = path.join(
   process.cwd(),
   'nitrogen/generated/android',
   'MunimLocationOnLoad.cpp'
 )
 
 
 const str = await readFile(androidOnLoadFile, { encoding: 'utf8' })
 // Only HybridMunimLocation lives in `com.munimlocation`. The Nitro view has to
 // stay in the generated package: its view manager creates it from there.
 await writeFile(
   androidOnLoadFile,
   str.replace(
     'Lcom/margelo/nitro/munimlocation/HybridMunimLocation;',
     'Lcom/munimlocation/HybridMunimLocation;'
   )
 )
}
androidWorkaround()