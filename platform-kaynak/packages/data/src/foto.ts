/** Fotoğraflar localStorage'a sığmaz; IndexedDB'de durur. Kayıtta yalnızca kimliği tutulur. */
let db: Promise<IDBDatabase> | null = null;
const ac = () => (db ??= new Promise<IDBDatabase>((tamam, hata) => {
  const i = indexedDB.open("santiye-foto", 1);
  i.onupgradeneeded = () => i.result.createObjectStore("foto");
  i.onsuccess = () => tamam(i.result); i.onerror = () => { db = null; hata(i.error); };
}));
async function islem<T>(mod: IDBTransactionMode, f: (d: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await ac()).transaction("foto", mod), r = f(t.objectStore("foto"));
  return new Promise((tamam, hata) => { t.oncomplete = () => tamam(r ? r.result : undefined); t.onerror = t.onabort = () => hata(t.error); });
}
export const fotoKaydet = (id: string, b: Blob) => islem("readwrite", (d) => d.put(b, id));
export const fotoAl = (id: string) => islem<Blob | undefined>("readonly", (d) => d.get(id));
export const fotoSil = (idler: string[]) => islem("readwrite", (d) => { idler.forEach((i) => d.delete(i)); });
