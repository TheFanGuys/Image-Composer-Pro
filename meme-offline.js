const packKey='meme-offline-sheets-v1';
const db=new Promise((resolve,reject)=>{
  const q=indexedDB.open('composer-offline-stickers',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('packs');
  q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
});
const operate=async(mode,command)=>{
  const connection=await db;
  return new Promise((resolve,reject)=>{
    const tx=connection.transaction('packs',mode),req=command(tx.objectStore('packs'));
    tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error||req.error);
  });
};
export function loadOfflinePack(){return operate('readonly',s=>s.get(packKey));}
export async function importOfflinePack(file){
  if(!file||file.size>12e6)throw Error('Choose the Composer sticker pack JSON (under 12 MB).');
  let parsed;
  try{parsed=JSON.parse(await file.text());}catch{throw Error('This isn’t a Composer sticker pack. Choose Composer-Memes-1005.stickerpack.json.');}
  if(parsed?.format!=='composer-sticker-pack'||parsed.version!==1||parsed.count!==1005||!Array.isArray(parsed.sheets)||parsed.sheets.length!==28)
    throw Error('Choose the full Composer-Memes-1005.stickerpack.json file.');
  const sheets=[];
  for(const data of parsed.sheets){
    if(typeof data!=='string'||data.length>950000||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('A sticker sheet is damaged.');
    let bytes;
    try{bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));}catch{throw Error('A sticker sheet is damaged.');}
    if(bytes.length<30||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw Error('A sticker sheet isn’t a WebP image.');
    const blob=new Blob([bytes],{type:'image/webp'}),url=URL.createObjectURL(blob);
    try{
      const im=new Image();im.src=url;await im.decode();if(im.naturalWidth!==960||im.naturalHeight!==960)throw Error('Wrong sheet size');
    }catch{throw Error('A sticker sheet couldn’t be opened.');}finally{URL.revokeObjectURL(url);}
    sheets.push(blob);
  }
  await operate('readwrite',s=>s.put(sheets,packKey));
  return sheets;
}
