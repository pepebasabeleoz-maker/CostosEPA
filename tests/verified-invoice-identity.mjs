import {canonicalCuit, tests as cuitTests} from './cuit-validation.mjs';
import {invoiceKey, tests as identityTests} from './invoice-identity.mjs';
export function verifiedInvoiceKey(record) {
  return invoiceKey({...record, issuer: canonicalCuit(record.issuer)});
}
export function duplicateStatus(candidate, existing) {
  const key = verifiedInvoiceKey(candidate);
  let unresolved = false;
  for (const record of existing) {
    let other;
    try { other = verifiedInvoiceKey(record); } catch { unresolved = true; continue; }
    if (other === key) return 'duplicate';
  }
  return unresolved ? 'review' : 'clear';
}
export function tests() {
  const a = {issuer:'20999999990',type:'FA',point:'1',number:'123'};
  const prefix = a.issuer.slice(0,10);
  const weights = [5,4,3,2,7,6,5,4,3,2];
  a.issuer = prefix + ((11-weights.reduce((s,w,i)=>s+w*Number(prefix[i]),0)%11)%11);
  const formatted = a.issuer.slice(0,2)+'-'+a.issuer.slice(2,10)+'-'+a.issuer.slice(10);
  const cases = [
    duplicateStatus(a,[a])==='duplicate',
    duplicateStatus({...a,issuer:formatted,point:'00001'},[a])==='duplicate',
    duplicateStatus({...a,number:'124'},[a])==='clear',
    duplicateStatus(a,[{...a,issuer:'bad'}])==='review',
    duplicateStatus(a,[{...a,issuer:'bad'},a])==='duplicate',
    duplicateStatus(a,[])==='clear'
  ];
  try { duplicateStatus({...a,issuer:'bad'},[]); cases.push(false); } catch { cases.push(true); }
  if (!cases.every(Boolean)) throw Error('verified identity test failed');
  return cases.length;
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('verified-invoice-identity.mjs')) console.log({cuit:cuitTests(),identity:identityTests(),integration:tests()});
