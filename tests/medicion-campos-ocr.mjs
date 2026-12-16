// Evaluación privada de campos OCR, sin acceso a red ni persistencia.
// Las referencias deben contener una fila por producto, en orden verificado.
export function evaluarCampos(referencia, lectura) {
  const campos = ['descripcion','cantidad','precio','iva','bonificacion','importe'];
  if (!Array.isArray(referencia) || !Array.isArray(lectura)) throw new TypeError('Se requieren filas');
  const resultado = Object.fromEntries(campos.map(c => [c,{aciertos:0,total:0}]));
  const normalizar = s => s.normalize('NFC').trim().replace(/\s+/g,' ').toUpperCase();
  const alineado = referencia.length === lectura.length;
  for (let i=0;i<referencia.length;i++) {
    for (const c of campos) {
      const esperado = referencia[i][c];
      if (esperado === null || esperado === undefined) continue;
      resultado[c].total++;
      const obtenido = alineado ? lectura[i]?.[c] : undefined;
      const igual = c === 'descripcion'
        ? typeof esperado === 'string' && typeof obtenido === 'string' && normalizar(esperado) === normalizar(obtenido)
        : typeof esperado === 'number' && typeof obtenido === 'number' && Number.isFinite(esperado) && Number.isFinite(obtenido) && Math.abs(esperado-obtenido)<1e-8;
      if (igual) resultado[c].aciertos++;
    }
  }
  const total = Object.values(resultado).reduce((s,c)=>s+c.total,0);
  const aciertos = Object.values(resultado).reduce((s,c)=>s+c.aciertos,0);
  return {campos:resultado,total,aciertos,precision:total?aciertos/total:null,alineado,filasEsperadas:referencia.length,filasLeidas:lectura.length};
}
