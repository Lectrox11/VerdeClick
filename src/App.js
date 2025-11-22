/* src/App.js
   Recolecta Canarias - Single-file React app (Tailwind required)

   - Copiar/pegar entero en src/App.js
   - Usa localStorage para persistencia (usuarios, empresas, entregas)
   - Diseño moderno y colorido con Tailwind
   - Comentarios explicativos incluidos
*/

import React, { useEffect, useState, useMemo } from "react";

/* -----------------------------
   CONFIG / DATOS INICIALES
   ----------------------------- */

// Local path to logo image you uploaded (developer-provided path)
const LOCAL_LOGO = "/mnt/data/A_vector-based_logo_for_a_sustainability-focused_i.png";

// Sample companies (images from Unsplash + pricePerKg)
const SAMPLE_COMPANIES = [
  {
    id: "c1",
    name: "Reciclados Canarias",
    wants: ["vidrio", "aluminio"],
    pricePerKg: { vidrio: 0.08, aluminio: 0.6 },
    image:
      "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=800&q=60",
  },
  {
    id: "c2",
    name: "EcoPlast Tenerife",
    wants: ["plastico"],
    pricePerKg: { plastico: 0.12 },
    image:
      "https://images.unsplash.com/photo-1581579183511-2f8a68a7f6a0?auto=format&fit=crop&w=800&q=60",
  },
  {
    id: "c3",
    name: "Chatarra Canaria",
    wants: ["aluminio"],
    pricePerKg: { aluminio: 0.55 },
    image:
      "https://images.unsplash.com/photo-1524594154900-0f550c2c4e1a?auto=format&fit=crop&w=800&q=60",
  },
];

// Materials
const MATERIALS = [
  { key: "vidrio", label: "Vidrio" },
  { key: "aluminio", label: "Latas / Aluminio" },
  { key: "plastico", label: "Plástico" },
];

// localStorage key
const DB_KEY = "recolecta_canarias_v1";

/* -----------------------------
   Helpers: DB load/save
   ----------------------------- */

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const init = {
        companies: SAMPLE_COMPANIES,
        users: [],
        deliveries: [],
      };
      localStorage.setItem(DB_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error cargando DB:", e);
    const init = { companies: SAMPLE_COMPANIES, users: [], deliveries: [] };
    localStorage.setItem(DB_KEY, JSON.stringify(init));
    return init;
  }
}
function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/* -----------------------------
   MAIN APP
   ----------------------------- */

export default function App() {
  const [db, setDb] = useState(() => loadDB());
  const [mode, setMode] = useState("home"); // home | login | register | deliver | admin | dashboard | profile
  const [currentUserId, setCurrentUserId] = useState(null);
  const [filters, setFilters] = useState({ material: "", search: "" });

  // Persist DB when changed
  useEffect(() => saveDB(db), [db]);

  // Derived values
  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) || null,
    [db.users, currentUserId]
  );

  // Basic auth (simple, localStorage)
  function registerUser({ name, email }) {
    const id = "u" + Date.now();
    const newUser = { id, name, email, balance: 0, points: 0, deliveries: [] };
    const newDb = { ...db, users: [...db.users, newUser] };
    setDb(newDb);
    setCurrentUserId(id);
    setMode("home");
  }
  function loginUser({ email }) {
    const user = db.users.find((u) => u.email === email);
    if (user) {
      setCurrentUserId(user.id);
      setMode("home");
      return true;
    }
    return false;
  }
  function logout() {
    setCurrentUserId(null);
    setMode("home");
  }

  // Create delivery report (user reports having delivered kilos to a company)
  function createDelivery({ userId, companyId, material, kilos, notes }) {
    const id = "d" + Date.now();
    const company = db.companies.find((c) => c.id === companyId);
    const price = (company?.pricePerKg?.[material] || 0);
    const amount = +(price * kilos).toFixed(2);

    // Points rule example: 1 punto por cada kilo * factor material
    const materialFactor = material === "aluminio" ? 3 : material === "plastico" ? 1.5 : 1;
    const points = Math.round(kilos * materialFactor);

    const delivery = {
      id,
      userId,
      companyId,
      material,
      kilos: +kilos,
      amount,
      notes,
      createdAt: new Date().toISOString(),
      status: "pendiente", // pendiente | confirmado | pagado
      paid: false,
      points,
    };
    const newDb = { ...db, deliveries: [delivery, ...db.deliveries] };
    setDb(newDb);
    setMode("home");
  }

  // Admin actions: confirm and pay deliveries
  function adminConfirmDelivery(deliveryId) {
    const deliveries = db.deliveries.map((d) =>
      d.id === deliveryId ? { ...d, status: d.paid ? "pagado" : "confirmado" } : d
    );
    setDb({ ...db, deliveries });
  }
  function adminPayDelivery(deliveryId) {
    const delivery = db.deliveries.find((d) => d.id === deliveryId);
    if (!delivery || delivery.paid) return;
    // add balance and points to user
    const users = db.users.map((u) =>
      u.id === delivery.userId
        ? { ...u, balance: +(u.balance + delivery.amount).toFixed(2), points: (u.points || 0) + (delivery.points || 0) }
        : u
    );
    const deliveries = db.deliveries.map((d) =>
      d.id === deliveryId ? { ...d, paid: true, status: "pagado" } : d
    );
    setDb({ ...db, users, deliveries });
  }

  // Dashboard metrics
  const totalKg = db.deliveries.reduce((s, d) => s + (d.kilos || 0), 0);
  const totalPaid = db.deliveries.reduce((s, d) => s + (d.paid ? d.amount : 0), 0);
  const totalUsers = db.users.length;
  const pendingCount = db.deliveries.filter((d) => d.status === "pendiente").length;

  // Filtered companies for listing
  const filteredCompanies = db.companies.filter((c) => {
    const byMaterial = !filters.material || c.wants.includes(filters.material);
    const bySearch = !filters.search || c.name.toLowerCase().includes(filters.search.toLowerCase());
    return byMaterial && bySearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50 to-emerald-100 text-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Header
          logo={LOCAL_LOGO}
          onNavigate={setMode}
          currentUser={currentUser}
          onLogout={logout}
        />

        {mode === "home" && (
          <>
            <Hero onPrimary={() => setMode(currentUser ? "deliver" : "login")} />
            <main className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className="lg:col-span-2 space-y-6">
                <section className="bg-white p-5 rounded-2xl shadow">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-semibold">Empresas recicladoras</h3>
                      <p className="text-sm text-gray-500">Filtra por material y elige la mejor oferta.</p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <select
                        className="p-2 rounded border"
                        value={filters.material}
                        onChange={(e) => setFilters((p) => ({ ...p, material: e.target.value }))}
                      >
                        <option value="">Todos los materiales</option>
                        {MATERIALS.map((m) => (
                          <option key={m.key} value={m.key}>{m.label}</option>
                        ))}
                      </select>
                      <input
                        className="p-2 border rounded"
                        placeholder="Buscar empresa..."
                        value={filters.search}
                        onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                      />
                    </div>
                  </div>

                  <CompanyList companies={filteredCompanies} />
                </section>

                <section className="bg-white p-5 rounded-2xl shadow">
                  <h3 className="text-lg font-semibold mb-3">Últimas entregas</h3>
                  <div className="space-y-3">
                    {db.deliveries.slice(0, 8).map((d) => {
                      const user = db.users.find((u) => u.id === d.userId);
                      const company = db.companies.find((c) => c.id === d.companyId);
                      return <DeliveryRow key={d.id} d={d} user={user} company={company} />;
                    })}
                    {db.deliveries.length === 0 && <p className="text-gray-500">No hay entregas registradas aún.</p>}
                  </div>
                </section>
              </section>

              <aside className="space-y-6">
                <div className="bg-white p-5 rounded-2xl shadow">
                  <h4 className="font-semibold">Panel rápido</h4>
                  <div className="mt-3 text-sm space-y-2">
                    <div>Total entregado: <strong>{totalKg} kg</strong></div>
                    <div>Total pagado: <strong>€{totalPaid.toFixed(2)}</strong></div>
                    <div>Usuarios: <strong>{totalUsers}</strong></div>
                    <div>Entregas pendientes: <strong>{pendingCount}</strong></div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <button onClick={() => setMode(currentUser ? "deliver" : "login")} className="py-2 rounded bg-gradient-to-r from-green-500 to-teal-400 text-white">Reportar entrega</button>
                    <button onClick={() => setMode('register')} className="py-2 rounded border">Regístrate</button>
                    <button onClick={() => setMode('dashboard')} className="py-2 rounded bg-white/70">Ver dashboard</button>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow">
                  <h5 className="font-semibold mb-2">Materiales principales</h5>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {MATERIALS.map((m) => (
                      <div key={m.key} className="p-2 bg-emerald-50 rounded text-center">{m.label}</div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow text-sm text-gray-700">
                  <strong>Consejo</strong>
                  <p className="mt-2">Separe correctamente los residuos para aumentar el precio por kilo y evitar rechazos.</p>
                </div>
              </aside>
            </main>
          </>
        )}

        {mode === "register" && <div className="mt-6"><Register onRegister={registerUser} /></div>}
        {mode === "login" && <div className="mt-6"><Login onLogin={loginUser} onCancel={() => setMode("home")} /></div>}
        {mode === "deliver" && <div className="mt-6"><DeliverForm companies={db.companies} currentUser={currentUser} onSubmit={createDelivery} onLogin={() => setMode("login")} /></div>}
        {mode === "profile" && <div className="mt-6"><UserPanel user={currentUser} deliveries={db.deliveries.filter(d => d.userId === currentUser?.id)} /></div>}
        {mode === "admin" && <div className="mt-6"><AdminPanel db={db} onConfirm={adminConfirmDelivery} onPay={adminPayDelivery} /></div>}
        {mode === "dashboard" && <div className="mt-6"><Dashboard db={db} totalKg={totalKg} totalPaid={totalPaid} /></div>}

        <Footer />
      </div>
    </div>
  );
}

/* -----------------------------
   Components: Header, Hero, Footer
   ----------------------------- */

function Header({ logo, onNavigate, currentUser, onLogout }) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-green-500 to-teal-400 flex items-center justify-center shadow">
          {/* logo: use local or fallback */}
          <img src={logo} alt="logo" className="w-10 h-10 object-contain" onError={(e)=> e.target.src='https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=400&q=60'} />
        </div>
        <div>
          <div className="text-xl font-bold">Recolecta Canarias</div>
          <div className="text-xs text-gray-500">Conecta recolectores y empresas recicladoras</div>
        </div>
      </div>

      <nav className="flex items-center gap-3">
        <button onClick={() => onNavigate("home")} className="px-3 py-2 rounded text-sm hover:bg-white/60">Inicio</button>
        <button onClick={() => onNavigate("deliver")} className="px-3 py-2 rounded text-sm hover:bg-white/60">Reportar</button>
        <button onClick={() => onNavigate("dashboard")} className="px-3 py-2 rounded text-sm hover:bg-white/60">Dashboard</button>
        <button onClick={() => onNavigate("admin")} className="px-3 py-2 rounded text-sm bg-white/50">Admin</button>

        {currentUser ? (
          <div className="flex items-center gap-2 bg-white p-2 rounded">
            <div className="text-sm">{currentUser.name}</div>
            <button onClick={() => { onNavigate("profile") }} className="text-xs underline">Perfil</button>
            <button onClick={onLogout} className="text-xs text-red-600 ml-2">Salir</button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => onNavigate("login")} className="px-3 py-2 rounded border text-sm">Entrar</button>
            <button onClick={() => onNavigate("register")} className="px-3 py-2 rounded bg-green-500 text-white text-sm">Regístrate</button>
          </div>
        )}
      </nav>
    </header>
  );
}

function Hero({ onPrimary }) {
  return (
    <section className="mt-6 bg-white p-8 rounded-2xl shadow flex flex-col md:flex-row items-center gap-6">
      <div className="flex-1">
        <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
          Convierte basura en beneficio <span className="text-green-600">— limpia Canarias</span>
        </h1>
        <p className="mt-3 text-gray-600">Únete a una red de recolectores y empresas para recoger vidrio, plástico y latas. Gana puntos y dinero por ayudar al medio ambiente.</p>
        <div className="mt-5 flex gap-3">
          <button onClick={onPrimary} className="px-4 py-2 rounded bg-gradient-to-r from-green-500 to-teal-400 text-white font-medium">Comenzar</button>
          <button className="px-4 py-2 rounded border">Cómo funciona</button>
        </div>
      </div>

      <div className="w-56 h-44 rounded-lg overflow-hidden shadow flex-shrink-0">
        <img src="https://images.unsplash.com/photo-1523961131990-5ea7c61b2107?auto=format&fit=crop&w=800&q=60" alt="Reciclaje" className="w-full h-full object-cover" />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-8 text-center text-sm text-gray-600">
      <div>© Recolecta Canarias — Proyecto estudiantil • Diseño sostenible</div>
    </footer>
  );
}

/* -----------------------------
   CompanyList & DeliveryRow components
   ----------------------------- */

function CompanyList({ companies }) {
  return (
    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
      {companies.map((c) => (
        <div key={c.id} className="flex gap-4 p-4 bg-emerald-50 rounded-lg items-center">
          <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
            <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1">
            <div className="font-semibold">{c.name}</div>
            <div className="text-xs text-gray-600">Acepta: {c.wants.join(", ")}</div>
          </div>
          <div className="text-right text-sm">
            {c.wants.map((w) => <div key={w}>€{(c.pricePerKg?.[w] ?? 0).toFixed(2)}/kg · {w}</div>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function DeliveryRow({ d, user, company }) {
  return (
    <div className="p-3 border rounded flex justify-between items-center bg-white">
      <div>
        <div className="text-sm text-gray-500">{new Date(d.createdAt).toLocaleString()}</div>
        <div className="font-medium">{d.kilos} kg · {d.material} · €{d.amount.toFixed(2)}</div>
        <div className="text-xs text-gray-500">{user?.name || 'Anónimo'} → {company?.name}</div>
      </div>
      <div className="text-sm text-right">
        <div className={`inline-block px-2 py-1 rounded text-white text-xs ${d.status === 'pendiente' ? 'bg-yellow-400' : d.status === 'confirmado' ? 'bg-green-400' : 'bg-blue-500'}`}>
          {d.status}
        </div>
      </div>
    </div>
  );
}

/* -----------------------------
   Register & Login
   ----------------------------- */

function Register({ onRegister }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow">
      <h2 className="text-xl font-semibold mb-3">Registro de Recolector</h2>
      <p className="text-sm text-gray-600 mb-4">Regístrate para empezar a reportar entregas y ganar recompensas.</p>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" className="w-full p-3 border rounded mb-3" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full p-3 border rounded mb-4" />
      <div className="flex gap-2">
        <button onClick={() => { if (!name || !email) return alert('Nombre y email requeridos'); onRegister({ name, email }); }} className="flex-1 py-2 rounded bg-green-500 text-white">Registrar</button>
        <button onClick={() => { setName(''); setEmail(''); }} className="py-2 px-3 rounded border">Limpiar</button>
      </div>
    </div>
  );
}

function Login({ onLogin, onCancel }) {
  const [email, setEmail] = useState("");
  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow">
      <h2 className="text-xl font-semibold mb-3">Entrar</h2>
      <p className="text-sm text-gray-600 mb-4">Introduce tu email para iniciar sesión.</p>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email registrado" className="w-full p-3 border rounded mb-4" />
      <div className="flex gap-2">
        <button onClick={() => { if (!email) return alert('Email requerido'); const ok = onLogin({ email }); if (!ok) alert('Usuario no encontrado'); }} className="flex-1 py-2 rounded bg-green-500 text-white">Entrar</button>
        <button onClick={onCancel} className="py-2 px-3 rounded border">Cancelar</button>
      </div>
    </div>
  );
}

/* -----------------------------
   Deliver Form (reportar entrega)
   ----------------------------- */

function DeliverForm({ companies, currentUser, onSubmit, onLogin }) {
  const [companyId, setCompanyId] = useState(companies[0]?.id || "");
  const [material, setMaterial] = useState("vidrio");
  const [kilos, setKilos] = useState(1);
  const [notes, setNotes] = useState("");

  function handleSubmit() {
    if (!currentUser) return onLogin?.();
    if (!companyId) return alert("Selecciona empresa");
    if (!kilos || kilos <= 0) return alert("Introduce kilos válidos");
    onSubmit({ userId: currentUser.id, companyId, material, kilos, notes });
    alert("Entrega registrada. Espera confirmación del administrador.");
    setKilos(1); setNotes("");
  }

  return (
    <div className="max-w-xl mx-auto bg-white p-6 rounded-2xl shadow">
      <h2 className="text-xl font-semibold mb-3">Reportar Entrega</h2>
      {!currentUser && <p className="text-sm text-red-600 mb-3">Necesitas iniciar sesión para reportar. Serás redirigido al login.</p>}
      <label className="text-sm">Empresa destino</label>
      <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="w-full p-3 border rounded mb-3">
        {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>

      <label className="text-sm">Material</label>
      <select value={material} onChange={(e) => setMaterial(e.target.value)} className="w-full p-3 border rounded mb-3">
        {MATERIALS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
      </select>

      <label className="text-sm">Kilos aproximados</label>
      <input type="number" value={kilos} onChange={(e) => setKilos(Number(e.target.value))} className="w-full p-3 border rounded mb-3" />

      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notas (lugar, observaciones...)" className="w-full p-3 border rounded mb-3" />

      <div className="flex gap-2">
        <button onClick={handleSubmit} className="flex-1 py-2 rounded bg-blue-600 text-white">Enviar entrega</button>
      </div>
    </div>
  );
}

/* -----------------------------
   User Panel
   ----------------------------- */

function UserPanel({ user, deliveries }) {
  if (!user) return <div className="bg-white p-6 rounded-2xl shadow">Inicia sesión para ver tu panel.</div>;
  return (
    <div className="bg-white p-6 rounded-2xl shadow max-w-3xl mx-auto">
      <h2 className="text-xl font-semibold mb-3">Panel de {user.name}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div className="p-4 bg-emerald-50 rounded">Saldo: <div className="font-bold">€{(user.balance||0).toFixed(2)}</div></div>
        <div className="p-4 bg-emerald-50 rounded">Puntos: <div className="font-bold">{user.points||0}</div></div>
        <div className="p-4 bg-emerald-50 rounded">Entregas: <div className="font-bold">{deliveries.length}</div></div>
      </div>

      <h3 className="font-semibold mb-2">Historial de entregas</h3>
      <div className="space-y-2">
        {deliveries.map(d => (
          <div key={d.id} className="p-3 border rounded flex justify-between items-center">
            <div>
              <div className="text-sm text-gray-500">{new Date(d.createdAt).toLocaleString()}</div>
              <div className="font-medium">{d.kilos} kg · {d.material} · €{d.amount.toFixed(2)}</div>
            </div>
            <div className="text-sm">
              <div className={`px-2 py-1 rounded text-white text-xs ${d.status==='pendiente' ? 'bg-yellow-400': d.status==='confirmado' ? 'bg-green-400':'bg-blue-500' }`}>{d.status}</div>
            </div>
          </div>
        ))}
        {deliveries.length === 0 && <p className="text-gray-500">No tienes entregas registradas.</p>}
      </div>
    </div>
  );
}

/* -----------------------------
   Admin Panel
   ----------------------------- */

function AdminPanel({ db, onConfirm, onPay }) {
  const pending = db.deliveries.filter(d => d.status === "pendiente");
  const confirmed = db.deliveries.filter(d => d.status === "confirmado");
  return (
    <div className="bg-white p-6 rounded-2xl shadow">
      <h2 className="text-xl font-semibold mb-4">Panel Administrativo</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border rounded">
          <h3 className="font-medium mb-2">Entregas pendientes ({pending.length})</h3>
          <div className="space-y-2">
            {pending.map(d => (
              <div key={d.id} className="flex justify-between items-center p-2 border rounded">
                <div>
                  <div className="text-sm">{d.kilos} kg · {d.material}</div>
                  <div className="text-xs text-gray-500">Por: {db.users.find(u=>u.id===d.userId)?.name || 'Anónimo'}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onConfirm(d.id)} className="px-2 py-1 rounded bg-yellow-300">Confirmar</button>
                  <button onClick={() => onPay(d.id)} className="px-2 py-1 rounded bg-green-400">Pagar</button>
                </div>
              </div>
            ))}
            {pending.length === 0 && <p className="text-gray-500">No hay entregas pendientes.</p>}
          </div>
        </div>

        <div className="p-4 border rounded">
          <h3 className="font-medium mb-2">Entregas confirmadas</h3>
          <div className="space-y-2">
            {confirmed.map(d => (
              <div key={d.id} className="flex justify-between items-center p-2 border rounded">
                <div className="text-sm">{d.kilos} kg · €{d.amount.toFixed(2)} · {d.material}</div>
                <div className="text-xs">{d.paid ? 'Pagado' : 'Pendiente'}</div>
              </div>
            ))}
            {confirmed.length === 0 && <p className="text-gray-500">No hay entregas confirmadas.</p>}
          </div>
        </div>
      </div>

      <section className="mt-4">
        <h3 className="font-medium mb-2">Usuarios</h3>
        <div className="space-y-2">
          {db.users.map(u => <div key={u.id} className="flex justify-between p-2 border rounded">{u.name} <span>Saldo: €{(u.balance||0).toFixed(2)} - Puntos: {u.points||0}</span></div>)}
          {db.users.length === 0 && <p className="text-gray-500">No hay usuarios registrados.</p>}
        </div>
      </section>
    </div>
  );
}

/* -----------------------------
   Dashboard - simple charts (SVG)
   ----------------------------- */

function Dashboard({ db, totalKg, totalPaid }) {
  // compute top materials distribution
  const byMaterial = db.deliveries.reduce((acc, d) => { acc[d.material] = (acc[d.material] || 0) + d.kilos; return acc; }, {});
  const materials = Object.keys(byMaterial);
  const maxKg = Math.max(...Object.values(byMaterial), 1);

  // simple line for growth: deliveries per day (last 7 days)
  const daysMap = {};
  for (let i=6;i>=0;i--) {
    const day = new Date(); day.setDate(day.getDate()-i);
    const key = day.toISOString().slice(0,10);
    daysMap[key] = 0;
  }
  db.deliveries.forEach(d => {
    const key = d.createdAt.slice(0,10);
    if (key in daysMap) daysMap[key] += d.kilos;
  });

  return (
    <div className="bg-white p-6 rounded-2xl shadow">
      <h2 className="text-xl font-semibold mb-4">Dashboard - Estadísticas</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="p-4 bg-emerald-50 rounded">
          <div className="text-sm">Total kg</div>
          <div className="text-2xl font-bold">{totalKg} kg</div>
        </div>
        <div className="p-4 bg-emerald-50 rounded">
          <div className="text-sm">Total pagado</div>
          <div className="text-2xl font-bold">€{totalPaid.toFixed(2)}</div>
        </div>
        <div className="p-4 bg-emerald-50 rounded">
          <div className="text-sm">Usuarios</div>
          <div className="text-2xl font-bold">{db.users.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 border rounded">
          <h4 className="font-medium mb-2">Distribución por material (kg)</h4>
          <div className="space-y-2">
            {materials.length === 0 && <div className="text-gray-500">No hay datos</div>}
            {materials.map(m => (
              <div key={m}>
                <div className="flex justify-between text-sm"><span>{m}</span><span>{byMaterial[m]} kg</span></div>
                <div className="w-full bg-gray-100 h-3 rounded mt-1">
                  <div style={{ width: `${(byMaterial[m]/maxKg)*100}%` }} className="h-3 rounded bg-gradient-to-r from-green-400 to-teal-400"></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border rounded">
          <h4 className="font-medium mb-2">Actividad últimos 7 días (kg)</h4>
          <svg viewBox="0 0 300 100" className="w-full h-24">
            {(() => {
              const keys = Object.keys(daysMap);
              const values = Object.values(daysMap);
              const maxVal = Math.max(...values, 1);
              const stepX = 300 / Math.max(keys.length -1, 1);
              return (
                <>
                  {/* area */}
                  <polyline
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="2"
                    points={values.map((v,i)=> `${i*stepX},${100 - (v/maxVal)*90}`).join(" ")}
                  />
                  {/* dots */}
                  {values.map((v,i)=> <circle key={i} cx={i*stepX} cy={100 - (v/maxVal)*90} r="3" fill="#059669" />)}
                </>
              );
            })()}
          </svg>
        </div>
      </div>
    </div>
  );
}
