const ready = new Promise((resolve,reject)=>{
  const r=indexedDB.open('image-composer-pro',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('assets');r.result.createObjectStore('projects');};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});
export async function storage(store,mode,run){
  const db=await ready;
  return new Promise((ok,no)=>{
    const tx=db.transaction(store,mode);const result=run(tx.objectStore(store));
    tx.oncomplete=()=>ok(result.result);tx.onabort=tx.onerror=()=>no(tx.error);
  });
}
export const put=(s,k,v)=>storage(s,'readwrite',t=>t.put(v,k));
export const get=(s,k)=>storage(s,'readonly',t=>t.get(k));
export const all=(s)=>storage(s,'readonly',t=>t.getAll());
export const id=()=>crypto.randomUUID();
