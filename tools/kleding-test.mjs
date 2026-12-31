import assert from 'node:assert/strict'
import {BufferGeometry,BufferAttribute,MeshStandardMaterial} from 'three'
import {outfit} from '../src/streetwear.js'

const programmas=new Set(),sleutels=new Set()
for(const [id,stijl,kleur] of [['07',0,0xffffff],['12',0,0xffffff],['milan',2,0xc42424],['finn',1,0x167c68],['joep',1,0x2847a3]]){
 const geo=new BufferGeometry(),mat=new MeshStandardMaterial()
 geo.setAttribute('skinWeight',new BufferAttribute(new Float32Array([.25,.75,0,0]),4))
 geo.setAttribute('skinIndex',new BufferAttribute(new Uint16Array([0,1,0,0]),4))
 outfit({geometry:geo,material:mat,skeleton:{bones:[{name:'Chest'},{name:'Hand'}]}},id)
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'}
 mat.onBeforeCompile(shader)
 assert.equal(geo.attributes.handMask.getX(0),.75)
 assert.equal(shader.uniforms.jacket.value.getHex(),kleur)
 assert.equal(shader.uniforms.jacketStyle.value,stijl)
 sleutels.add(mat.customProgramCacheKey())
 programmas.add(shader.vertexShader+shader.fragmentShader)
}
assert.equal(sleutels.size,1)
assert.equal(programmas.size,1)
console.log('Vijf outfits, één gedeeld shaderprogramma, eigen kleur en patroon OK')
