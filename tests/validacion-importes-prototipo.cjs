// Prototipo puro: no consulta ni modifica Supabase.
function validarImportes({bultos,contenido,precio,descuento,iva,subtotal}){
 const leer=(v)=>{if(typeof v!=='number' && (typeof v!=='string'||!/^\d+(?:[.,]\d+)?$/.test(v.trim())))throw Error('Importe ausente o ambiguo');const n=Number(String(v).replace(',','.'));if(!Number.isFinite(n))throw Error('Importe inválido');return n;};
 const [b,q,p,d,v]=[bultos,contenido,precio,descuento,iva].map(leer);
 if(b<=0||q<=0||p<=0||d<0||d>=100||![0,10.5,21,27].includes(v))throw Error('Revisar cantidades, descuento o IVA');
 const neto=b*p*(1-d/100), cantidad=b*q, bruto=neto*(1+v/100), costo=bruto/cantidad;
 if(![neto,cantidad,bruto,costo].every(n=>Number.isFinite(n)&&n>0))throw Error('Cálculo inválido');
 if(subtotal!==undefined&&subtotal!==null&&subtotal!==''){const s=leer(subtotal);if(s<=0||Math.abs(neto-s)>0.020000001)throw Error('Subtotal no coincide');}
 if(Number(costo.toFixed(4))<=0)throw Error('Costo redondeado a cero');
 return {neto,cantidad,bruto,costo:Number(costo.toFixed(4))};
}
const base={bultos:2,contenido:25,precio:10000,descuento:10,iva:21,subtotal:18000};
const casos=[
 ['IVA y descuento',base,435.6],
 ['IVA reducido',{...base,iva:'10,5'},397.8],
 ['IVA cero',{...base,iva:0},360],
 ['IVA vacío',{...base,iva:''},null],
 ['IVA no contemplado',{...base,iva:20},null],
 ['descuento total',{...base,descuento:100},null],
 ['subtotal discordante',{...base,subtotal:18001},null],
 ['cantidad cero',{...base,contenido:0},null],
 ['precio ambiguo',{...base,precio:'10.000,00'},null],
 ['descuento vacío',{...base,descuento:''},null]
];
for(const [nombre,entrada,esperado] of casos){let obtenido;try{obtenido=validarImportes(entrada).costo}catch(e){obtenido=null}if(obtenido!==esperado)throw Error(nombre+': '+obtenido+' != '+esperado);}
