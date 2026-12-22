import {test} from 'node:test'
import assert from 'node:assert/strict'
import {layout,paginate} from './paginate.mjs'
import {PDFDocument} from 'pdf-lib'
import icons from './icons.json' with {type:'json'}
for(const paper of ['Letter','A4']){
 test(paper+' slices cover every pixel once',()=>{
 for(const width of [1,128,1024,1920])for(const height of [1,700,1080,9200,32000]){
 let y=0
 for(const slice of layout(width,height,paper)){
 assert.equal(y,slice.top);assert.ok(slice.y>=23.999);y+=slice.rows
 }
 assert.equal(y,height)
 }
 })
}
test('reject invalid dimensions',()=>assert.throws(()=>layout(-1,10)))
test('round trip multipage document',async()=>{
 const png=Buffer.from(icons['icon128.png'],'base64')
 const bytes=await paginate(PDFDocument,128,450,async()=>png,'Letter')
 const doc=await PDFDocument.load(bytes)
 assert.equal(doc.getPageCount(),3)
 assert.equal(doc.getPage(2).getWidth(),612)
})
