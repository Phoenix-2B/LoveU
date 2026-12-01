// Pont Firebase pour « Nous deux » : branche l'appli sur Firestore + connexion anonyme.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, onSnapshot, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDJ5NtOkqMFmrTfI99XQ52AQVTyPuZSsD0",
  authDomain: "loveu-954d1.firebaseapp.com",
  projectId: "loveu-954d1",
  storageBucket: "loveu-954d1.firebasestorage.app",
  messagingSenderId: "1015187742790",
  appId: "1:1015187742790:web:4df958703ed125a646ea47"
};

const fail = e => { console.error(e); window.dispatchEvent(new CustomEvent("fberr", { detail: e })); };

try {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  let fs;
  try {
    fs = initializeFirestore(app, { ignoreUndefinedProperties: true,
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
  }

  // Connexion anonyme : le même appareil garde le même identifiant.
  if (auth.authStateReady) await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  const uid = auth.currentUser.uid;

  // Adaptateur : même interface que celle utilisée par l'appli (doc, collection, onSnapshot, ...).
  const ds = s => ({ id: s.id, exists: s.exists(), data: () => s.data() || {} });
  const qs = q => ({ docs: q.docs.map(d => ({ id: d.id, data: () => d.data() })) });
  const D = ref => ({
    id: ref.id, path: ref.path,
    get: async () => ds(await getDoc(ref)),
    set: d => setDoc(ref, d),
    update: d => updateDoc(ref, d),
    delete: () => deleteDoc(ref),
    collection: n => C(collection(ref, n)),
    onSnapshot: cb => onSnapshot(ref, s => cb(ds(s)), fail)
  });
  const C = (col, order) => ({
    doc: id => D(id ? doc(col, id) : doc(col)),
    add: async d => D(await addDoc(col, d)),
    get: async () => qs(await getDocs(order ? query(col, order) : col)),
    orderBy: f => C(col, orderBy(f)),
    onSnapshot: cb => onSnapshot(order ? query(col, order) : col, q => cb(qs(q)), fail)
  });
  const db = { doc: p => D(doc(fs, p)), collection: p => C(collection(fs, p)) };

  const downloads = { save: async ({ filename, data }) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(data); a.download = filename;
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  } };

  window.__fbResolve({ user: { id: async () => uid }, db, downloads, assets: null });
} catch (e) {
  fail(e);
  window.__fbResolve({});
}
