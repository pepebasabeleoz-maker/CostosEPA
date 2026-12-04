// Prototipo puro: no llama a Supabase. Coincidencia conservadora, no identidad fiscal.
function normalizarProveedor(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
}
function detectarCoincidencias(fecha, proveedor, items, historial) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !normalizarProveedor(proveedor) || !items.length) throw Error('Datos incompletos');
  return items.filter(m => historial.some(h =>
    h.fecha === fecha &&
    normalizarProveedor(h.proveedor) === normalizarProveedor(proveedor) &&
    String(h.materia_prima_id) === String(m.id) &&
    Number.isFinite(Number(h.costo_unitario)) && h.costo_unitario != null && h.costo_unitario !== '' &&
    Number.isFinite(Number(m.nuevo)) && m.nuevo != null && m.nuevo !== '' &&
    Math.abs(Number(h.costo_unitario)-Number(m.nuevo)) < 0.00005
  ));
}
const fecha='2026-10-19', proveedor='Diamante';
const items=[{id:1,nuevo:996.759},{id:2,nuevo:1047.341},{id:3,nuevo:1959.8975}];
const historial=items.map(m=>({fecha,proveedor:' DIAMANTE ',materia_prima_id:String(m.id),costo_unitario:String(m.nuevo)}));
const casos=[
 ['tres coincidencias',detectarCoincidencias(fecha,proveedor,items,historial).length,3],
 ['fecha diferente',detectarCoincidencias('2026-10-20',proveedor,items,historial).length,0],
 ['proveedor diferente',detectarCoincidencias(fecha,'Otro',items,historial).length,0],
 ['parcial',detectarCoincidencias(fecha,proveedor,items,historial.slice(0,1)).length,1],
 ['precio distinto',detectarCoincidencias(fecha,proveedor,[{id:1,nuevo:997}],historial).length,0],
 ['harinas no intercambiables',detectarCoincidencias(fecha,proveedor,[{id:2,nuevo:996.759}],historial).length,0]
];
for(const [nombre,real,esperado] of casos) if(real!==esperado) throw Error(nombre);
console.log(casos.length+' pruebas superadas');
