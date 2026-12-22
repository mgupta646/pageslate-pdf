import {copyFileSync as copy,mkdirSync,writeFileSync} from 'node:fs'
import icons from './icons.json' with {type:'json'}
mkdirSync('dist',{recursive:true})
for (const f of ['index.html','popup.html','style.css','manifest.json','PRIVACY.txt','paginate.mjs','store.mjs','popup.js','studio.js']) copy(f,'dist/'+f)
copy('node_modules/pdf-lib/dist/pdf-lib.min.js','dist/pdf-lib.min.js')
copy('node_modules/pdf-lib/LICENSE.md','dist/PDF-LICENSE.md')
for(const [file,bytes] of Object.entries(icons))writeFileSync('dist/'+file,Buffer.from(bytes,'base64'))
