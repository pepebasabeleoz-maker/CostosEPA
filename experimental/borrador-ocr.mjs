// Adaptador de borrador OCR, sin persistencia ni acceso a Supabase.
import {agregarLinea,resumirCantidades} from './renglones.mjs';
export function incorporarOCR(lineas,{clave,materia,campos,descripcion,fecha,proveedor}) {
  if(!materia || materia.id==null || !materia.unidad_base || !fecha || !proveedor?.trim()) throw Error('Contexto incompleto');
  const tipo=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().match(/\bHARINA\s+(0000|000)\b/)?.[1];
  const detectado=tipo(descripcion), elegido=tipo(materia.nombre);
  if(detectado && detectado!==elegido) throw Error('Variedad de harina incompatible');
  if(lineas.some(l=>l.fecha!==fecha || l.proveedor!==proveedor.trim())) throw Error('No mezclar comprobantes');
  const n=k=>{const v=campos[k];if(v==null || String(v).trim()==='') throw Error('Campo obligatorio: '+k);return Number(v);};
  const nuevas=agregarLinea(lineas,{id:materia.id,bultos:n('bultos'),contenido:n('contenido'),precio:n('precio'),descuento:n('descuento'),iva:n('iva'),subtotal:campos.subtotal==null||String(campos.subtotal).trim()===''?null:n('subtotal')},clave);
  return [...lineas,{...nuevas.at(-1),nombre:materia.nombre,unidad:materia.unidad_base,descripcion,fecha,proveedor:proveedor.trim()}];
}
export function resumenBorrador(lineas){return {cantidades:resumirCantidades(lineas),total:lineas.reduce((s,l)=>s+l.total,0)};}
