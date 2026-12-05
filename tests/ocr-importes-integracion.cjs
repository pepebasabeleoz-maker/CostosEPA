// Ejecutar: node --test tests/ocr-importes-integracion.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('function interpretarImportesOCR(');
const end=html.indexOf('function detectarRenglonesV5(',start);
assert.ok(start>=0 && end>start);
const ctx=vm.createContext({});
vm.runInContext(html.slice(start,end),ctx);
for(const [line,n,expected] of [["21,00% 10.000,00 10,00 18.000,00",2,true],["2,50% 100,00 0,00 100,00",1,true],["5,00% 100,00 0,00 100,00",1,true],["27,00% 100,00 0,00 100,00",1,true],["10,50% 23738.01 5,00 45102.22",2,true],["21,00% 100,00 100,00 0,00",1,false],["21,00% 100,00 0,00 99,90",1,false],["21,00% 100,00 0,00 100,00",0,false],["3,00% 100,00 0,00 100,00",1,false]]){
 test(line+' / bultos '+n,()=>assert.equal(Boolean(ctx.interpretarImportesOCR(line,n)),expected));
}
