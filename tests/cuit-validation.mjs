// Validación aislada de CUIT: no acredita inscripción fiscal.
export function validCuit(value) {
  if (typeof value !== "string" || !/^(?:\d{11}|\d{2}-\d{8}-\d)$/.test(value)) return false;
  const digits = value.replace(/-/g,"");
  if (/^(\d)\1{10}$/.test(digits)) return false;
  const weights=[5,4,3,2,7,6,5,4,3,2];
  const sum=weights.reduce((s,w,i)=>s+w*Number(digits[i]),0);
  const check=(11-sum%11)%11;
  return check<10 && check===Number(digits[10]);
}
export function canonicalCuit(value) {
  if (!validCuit(value)) throw Error("CUIT inválido: revisar antes de conciliar");
  return value.replace(/-/g,"");
}
export function tests(){
  // Secuencias sintéticas, no consultadas en registros fiscales.
  const prefix="2099999998";
  const weights=[5,4,3,2,7,6,5,4,3,2];
  const digit=(11-weights.reduce((s,w,i)=>s+w*Number(prefix[i]),0)%11)%11;
  const good=prefix+digit;
  const formatted=good.slice(0,2)+"-"+good.slice(2,10)+"-"+good.slice(10);
  const cases=[validCuit(good),validCuit(formatted),canonicalCuit(formatted)===good,!validCuit(good.slice(0,10)+((digit+1)%10)),!validCuit("00000000000"),!validCuit("11111111111"),!validCuit(null),!validCuit(123),!validCuit(" "+good),!validCuit(good.slice(0,10))];
  if(!cases.every(Boolean)) throw Error("CUIT test failed");
  return cases.length;
}
if(typeof process!=="undefined" && process.argv[1]?.endsWith("cuit-validation.mjs")) console.log(tests()+" checks passed");
