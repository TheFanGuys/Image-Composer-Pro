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

// Allocate a stable project number and write the project and optional final PNG together.
export async function saveCreation(record,png){
  const db=await ready;
  return new Promise((ok,no)=>{
    const tx=db.transaction(['projects','assets'],'readwrite');
    const t=tx.objectStore('projects');
    tx.oncomplete=()=>ok(record);
    tx.onabort=tx.onerror=()=>no(tx.error||Error('Could not save project.'));
    const prior=t.get(record.id);
    prior.onsuccess=()=>{
      const before=prior.result;
      const write=()=>{
        if(png){
          tx.objectStore('assets').put(png,'finished:'+record.id);
          record.finishedAt=Date.now();
        }else if(before?.finishedAt)record.finishedAt=before.finishedAt;
        t.put(record,record.id);t.put(record.id,'active');
      };
      if(before?.number){record.number=before.number;write();}
      else if(record.layers.length){
        const next=t.get('creationCounter');
        next.onsuccess=()=>{
          record.number=(Number.isSafeInteger(next.result)?next.result:0)+1;
          t.put(record.number,'creationCounter');write();
        };
      }else write();
    };
  });
}
