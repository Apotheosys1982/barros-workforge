// WF.Macro.Structure v1. A structural pass has no authority or semantic meaning.
const codes = ['OK','LIMIT','PREFIX','TOKEN','MISSING_UNIT','UNIT_LIMIT','TYPE'] as const
export function parseMacro(text:string) {
  const fail=(error:number)=>({ok:false,code:codes[error],name:'',units:[] as string[]})
  if(typeof text!=='string')return fail(6)
  if(text.length>4096||new TextEncoder().encode(text).length>4096)return fail(1)
  if(!text.startsWith('@@'))return fail(2)
  const fields=text.slice(2).split(';')
  for(const [n,word] of fields.entries()){
    if(n>64)return fail(5)
    if(!/^[A-Z][A-Za-z0-9]*$/.test(word))return fail(3)
  }
  if(fields.length<2)return fail(4)
  return {ok:true,code:codes[0],name:fields[0],units:fields.slice(1)}
}
