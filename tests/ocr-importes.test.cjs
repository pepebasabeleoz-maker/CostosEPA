// Synthetic regression tests for the actual inline OCR parser.
 // Run: node --test tests/ocr-importes.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function interpretarImportesOCR(');
const end=html.indexOf('function detectarRenglonesV5(',start);
assert.ok(start>=0 && end>start,'OCR parser not found');
const parse=vm.runInNewContext(html.slice(start,end)+'\ninterpretarImportesOCR');
const cases=[
 ['discount applied once','21,00% 1000,00 10,00 1800,00',2,{iva:21,precio:1000,descuento:10,subtotal:1800}],
 ['zero VAT and discount','0,00% 100,00 0,00 100,00',1,{iva:0,precio:100,descuento:0,subtotal:100}],
 ['grouped thousands','10,50% 1.234.567,89 0,00 1.234.567,89',1,{iva:10.5,precio:1234567.89,descuento:0,subtotal:1234567.89}],
 ['wrong quantity','21,00% 1000,00 10,00 1800,00',3,null],
 ['missing subtotal','21,00% 1000,00 10,00',2,null],
 ['unknown VAT','22,00% 100,00 0,00 100,00',1,null],
 ['double discount','21,00% 1000,00 10,00 1620,00',2,null],
 ['malformed grouping','21,00% 12.34,56 0,00 1234,56',1,null],
 ['zero quantity','21,00% 100,00 0,00 100,00',0,null],
 ['subtotal mismatch','21,00% 100,00 0,00 100,03',1,null]
];
for(const [name,row,qty,expected] of cases) test(name,()=>assert.deepEqual(JSON.parse(JSON.stringify(parse(row,qty))),expected));
