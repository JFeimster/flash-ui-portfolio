// Inspects generated ZIP bytes locally after export, no decompression/no network.
// Supports the existing Capability Factory ZIP writer's uncompressed/stored entries only.
function safePath(path){return path.length>0&&!path.startsWith('/')&&!path.includes('\\')&&!path.split('/').some(p=>!p||p==='.'||p==='..')&&!/[\u0000-\u001f]/.test(path)}
function crc32(bytes){let n=0xffffffff;for(const b of bytes){n^=b;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return(n^0xffffffff)>>>0;}
export async function validateGeneratedZip(blob,expected=[]){
 const bytes=new Uint8Array(await blob.arrayBuffer()),dv=new DataView(bytes.buffer);let offset=0,names=[];const errors=[];const decoder=new TextDecoder('utf-8',{fatal:true});
 try{
  while(offset+30<=bytes.length&&dv.getUint32(offset,true)===0x04034b50){
   const method=dv.getUint16(offset+8,true),crc=dv.getUint32(offset+14,true),size=dv.getUint32(offset+18,true),compressed=dv.getUint32(offset+22,true),nlen=dv.getUint16(offset+26,true),elen=dv.getUint16(offset+28,true);
   const payload=offset+30+nlen+elen;if(!nlen||payload+compressed>bytes.length)throw Error('Truncated local file');
   const name=decoder.decode(bytes.slice(offset+30,offset+30+nlen));
   if(!safePath(name))errors.push('Unsafe ZIP path: '+name);
   if(method!==0)errors.push('Unexpected ZIP compression method for '+name);
   if(size!==compressed)errors.push('Unexpected compressed size for '+name);
   if(crc32(bytes.slice(payload,payload+compressed))!==crc)errors.push('CRC mismatch: '+name);
   if(names.includes(name))errors.push('Duplicate archive path: '+name);
   names.push(name);offset=payload+compressed;
  }
  if(offset+46>bytes.length||dv.getUint32(offset,true)!==0x02014b50)errors.push('Central directory missing');
  const end=bytes.length-22;
  if(end<0||dv.getUint32(end,true)!==0x06054b50)errors.push('ZIP end-of-central-directory signature missing');
  else if(dv.getUint16(end+10,true)!==names.length)errors.push('ZIP entry count mismatch');
  for(const p of expected)if(!names.includes(p))errors.push('Expected generated file missing: '+p);
 }catch(e){errors.push(e.message)}
 return {ok:!errors.length,entries:names.length,errors,paths:names};
}
