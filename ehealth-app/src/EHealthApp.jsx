import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";

// ─── ⚠️  Paste your deployed contract address here ────────────────────────────
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const CONTRACT_ABI = [
  "function registerDoctor(address,string,string) external",
  "function revokeDoctor(address) external",
  "function getDoctorList() external view returns (tuple(address addr,string name,string specialty,bool active)[])",
  "function addVisit(address,string,string,string) external",
  "function getPatientHistory(address) external view returns (tuple(uint256 timestamp,address doctor,string doctorName,string diagnosis,string prescription,string notes)[])",
  "function getMyPatients() external view returns (address[])",
  "function getMyHistory() external view returns (tuple(uint256 timestamp,address doctor,string doctorName,string diagnosis,string prescription,string notes)[])",
  "function isOwner() external view returns (bool)",
  "function isDoctor(address) external view returns (bool)",
  "function getDoctor(address) external view returns (tuple(address addr,string name,string specialty,bool active))",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const short  = (a) => a ? `${a.slice(0,6)}…${a.slice(-4)}` : "—";
const fmtDate = (ts) => new Date(Number(ts)*1000).toLocaleString("fr-FR",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
const fmtShort = (ts) => new Date(Number(ts)*1000).toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"});
const initials = (name) => name ? name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2) : "??";

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  pulse:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  users:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  doctor:  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  plus:    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  clock:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  chart:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  shield:  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  wallet:  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
  steth:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><circle cx="18" cy="17" r="3"/></svg>,
  pill:    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/></svg>,
  file:    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  ban:     <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  check:   <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  search:  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  chevron: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>,
  warn:    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  chain:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  heart:   <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.27 2 8.5 2 5.41 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.08C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.41 22 8.5c0 3.77-3.4 6.86-8.55 11.53L12 21.35z"/></svg>,
};

// ─── Spinner ──────────────────────────────────────────────────────────────────
const Spin = () => (
  <span className="inline-block w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"/>
);

// ─── Toast/Alert ──────────────────────────────────────────────────────────────
const Toast = ({ msg }) => {
  if (!msg) return null;
  const isErr = msg.type === "error";
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium mb-5 border animate-fade-up
      ${isErr
        ? "bg-red-500/10 border-red-500/25 text-red-300"
        : "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"}`}>
      <span className="shrink-0">{isErr ? Icon.warn : Icon.check}</span>
      {msg.text}
    </div>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, accent, sub }) => (
  <div className={`relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.03] p-5 hover:border-white/10 transition-all hover:-translate-y-0.5 group`}>
    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-br ${accent} to-transparent`}/>
    <div className="relative">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${accent.replace("from-","bg-").split(" ")[0]}/10 text-sky-400`}>
        {icon}
      </div>
      <div className="text-3xl font-black text-white tracking-tight mb-1">{value}</div>
      <div className="text-sm text-slate-400 font-medium">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  </div>
);

// ─── Visit Card ───────────────────────────────────────────────────────────────
const VisitCard = ({ visit, idx }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="group rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-sky-500/20 transition-all overflow-hidden mb-3 animate-fade-up"
      style={{ animationDelay: `${idx * 0.07}s` }}>
      <button className="w-full text-left px-5 py-4 flex items-start justify-between gap-4" onClick={() => setOpen(o => !o)}>
        <div className="flex items-start gap-4">
          <div className="mt-0.5 w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center text-sm font-bold shrink-0">
            {idx + 1}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                Visite #{idx + 1}
              </span>
              <span className="text-xs text-slate-500">{fmtDate(visit.timestamp)}</span>
            </div>
            <p className="font-semibold text-white text-sm">{visit.diagnosis}</p>
            <p className="text-xs text-slate-400 mt-0.5">Dr. {visit.doctorName || short(visit.doctor)}</p>
          </div>
        </div>
        <span className={`text-slate-500 transition-transform duration-200 mt-1 shrink-0 ${open ? "rotate-90" : ""}`}>
          {Icon.chevron}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 pt-0 animate-fade-up border-t border-white/5">
          <div className="grid grid-cols-2 gap-4 mt-4 mb-4">
            <div className="rounded-xl bg-black/20 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-500 uppercase tracking-wider mb-2">
                {Icon.pill} Prescription
              </div>
              <p className="text-sm text-slate-200">{visit.prescription}</p>
            </div>
            <div className="rounded-xl bg-black/20 p-3">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Médecin traitant</div>
              <p className="font-mono text-xs text-sky-400">{short(visit.doctor)}</p>
            </div>
          </div>
          {visit.notes && (
            <div className="rounded-xl bg-black/20 border border-white/5 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {Icon.file} Notes cliniques
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{visit.notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────
const Empty = ({ title, sub }) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center mb-4 text-slate-600">
      {Icon.file}
    </div>
    <p className="text-slate-300 font-semibold mb-1">{title}</p>
    <p className="text-sm text-slate-500">{sub}</p>
  </div>
);

// ─── Nav Item ─────────────────────────────────────────────────────────────────
const NavItem = ({ icon, label, active, onClick, badge }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
      ${active
        ? "bg-sky-500/15 text-sky-400 border border-sky-500/20 shadow-lg shadow-sky-900/20"
        : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
      }`}
  >
    <span className={active ? "text-sky-400" : "text-slate-500"}>{icon}</span>
    <span className="flex-1 text-left">{label}</span>
    {badge != null && (
      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400">{badge}</span>
    )}
  </button>
);

// ─── Input ────────────────────────────────────────────────────────────────────
const Input = ({ label, placeholder, value, onChange, icon, mono }) => (
  <div>
    {label && <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{label}</label>}
    <div className="relative">
      {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{icon}</span>}
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-black/30 border border-white/8 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-600
          focus:outline-none focus:border-sky-500/50 focus:ring-2 focus:ring-sky-500/15 transition-all
          ${icon ? "pl-10" : ""} ${mono ? "font-mono text-xs" : ""}`}
      />
    </div>
  </div>
);

const Textarea = ({ label, placeholder, value, onChange }) => (
  <div>
    {label && <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">{label}</label>}
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={3}
      className="w-full bg-black/30 border border-white/8 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-600
        focus:outline-none focus:border-sky-500/50 focus:ring-2 focus:ring-sky-500/15 transition-all resize-none"
    />
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN APP
// ─────────────────────────────────────────────────────────────────────────────
export default function EHealthApp() {
  const [account, setAccount]     = useState(null);
  const [role, setRole]           = useState(null);
  const [page, setPage]           = useState("dashboard");
  const [loading, setLoading]     = useState(false);
  const [msg, setMsg]             = useState(null);
  const [contract, setContract]   = useState(null);
  const [doctorInfo, setDoctorInfo] = useState(null);

  // Data
  const [doctorList, setDoctorList]         = useState([]);
  const [myPatients, setMyPatients]         = useState([]);
  const [patientHistory, setPatientHistory] = useState([]);
  const [myHistory, setMyHistory]           = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Forms
  const [patientAddr, setPatientAddr] = useState("");
  const [diagnosis, setDiagnosis]     = useState("");
  const [prescription, setPrescription] = useState("");
  const [notes, setNotes]             = useState("");
  const [searchAddr, setSearchAddr]   = useState("");
  const [regAddr, setRegAddr]         = useState("");
  const [regName, setRegName]         = useState("");
  const [regSpec, setRegSpec]         = useState("");

  const showMsg = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 5000);
  };

  // ── Connect wallet ──────────────────────────────────────────────────────────
  const connect = useCallback(async () => {
    if (!window.ethereum) return showMsg("MetaMask non détecté !", "error");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      if (!accounts.length) return;
      const signer = await provider.getSigner();
      const addr   = accounts[0];

      setAccount(addr); setRole(null); setDoctorInfo(null);
      const c = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      setContract(c);

      let r = "patient";
      try { if (await c.isOwner()) r = "owner"; } catch {}
      if (r === "patient") { try { if (await c.isDoctor(addr)) r = "doctor"; } catch {} }

      setRole(r);
      if (r === "doctor") { try { setDoctorInfo(await c.getDoctor(addr)); } catch {} }
    } catch (e) {
      showMsg(e.message || "Erreur de connexion", "error");
    }
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;
    window.ethereum.request({ method: "eth_accounts" }).then(a => { if (a.length) connect(); });
    window.ethereum.on("accountsChanged", connect);
    return () => window.ethereum.removeListener("accountsChanged", connect);
  }, [connect]);

  // ── Loaders ─────────────────────────────────────────────────────────────────
  const loadDoctors = async () => {
    try { setDoctorList([...await contract.getDoctorList()]); } catch (e) { showMsg(e.reason || e.message, "error"); }
  };
  const loadMyPatients = async () => {
    try { setMyPatients([...await contract.getMyPatients()]); } catch (e) { showMsg(e.reason || e.message, "error"); }
  };
  const loadPatientHistory = async (addr) => {
    setLoading(true);
    try { setPatientHistory([...await contract.getPatientHistory(addr)]); setSelectedPatient(addr); }
    catch (e) { showMsg(e.reason || e.message, "error"); }
    setLoading(false);
  };
  const loadMyHistory = async () => {
    setLoading(true);
    try { setMyHistory([...await contract.getMyHistory()]); }
    catch (e) { showMsg(e.reason || e.message, "error"); }
    setLoading(false);
  };

  useEffect(() => {
    if (!contract || !role) return;
    if (role === "owner")   loadDoctors();
    if (role === "doctor")  loadMyPatients();
    if (role === "patient") loadMyHistory();
  }, [contract, role]);

  // ── Actions ─────────────────────────────────────────────────────────────────
  const doAddVisit = async () => {
    if (!patientAddr || !diagnosis || !prescription)
      return showMsg("Remplissez tous les champs obligatoires (*)", "error");
    setLoading(true);
    try {
      showMsg("⏳ Transaction en cours...");
      await (await contract.addVisit(patientAddr, diagnosis, prescription, notes)).wait();
      showMsg("✅ Visite enregistrée sur la blockchain !");
      setPatientAddr(""); setDiagnosis(""); setPrescription(""); setNotes("");
      loadMyPatients();
    } catch (e) { showMsg(e.reason || e.message, "error"); }
    setLoading(false);
  };

  const doRegisterDoctor = async () => {
    if (!regAddr || !regName) return showMsg("Adresse et nom requis", "error");
    setLoading(true);
    try {
      showMsg("⏳ Enregistrement en cours...");
      await (await contract.registerDoctor(regAddr, regName, regSpec || "Généraliste")).wait();
      showMsg(`✅ Dr. ${regName} enregistré avec succès !`);
      setRegAddr(""); setRegName(""); setRegSpec("");
      loadDoctors();
    } catch (e) { showMsg(e.reason || e.message, "error"); }
    setLoading(false);
  };

  const doRevokeDoctor = async (addr) => {
    setLoading(true);
    try {
      await (await contract.revokeDoctor(addr)).wait();
      showMsg("✅ Accès révoqué");
      loadDoctors();
    } catch (e) { showMsg(e.reason || e.message, "error"); }
    setLoading(false);
  };

  const roleColor = { owner: "text-amber-400", doctor: "text-sky-400", patient: "text-emerald-400" }[role] || "text-slate-400";
  const roleBg    = { owner: "bg-amber-500/10 border-amber-500/20", doctor: "bg-sky-500/10 border-sky-500/20", patient: "bg-emerald-500/10 border-emerald-500/20" }[role] || "";
  const roleLabel = { owner: "Administrateur", doctor: "Médecin", patient: "Patient" }[role] || "";
  const roleEmoji = { owner: "👑", doctor: "👨‍⚕️", patient: "🧑" }[role] || "?";

  const activeDoctors  = doctorList.filter(d => d.active).length;
  const revokedDoctors = doctorList.length - activeDoctors;

  // ── NAV CONFIG ───────────────────────────────────────────────────────────────
  const navConfig = {
    owner: [
      { id: "dashboard", label: "Tableau de bord", icon: Icon.chart },
      { id: "doctors",   label: "Médecins",         icon: Icon.steth, badge: doctorList.length },
      { id: "register",  label: "Ajouter un médecin", icon: Icon.plus },
    ],
    doctor: [
      { id: "dashboard", label: "Tableau de bord",  icon: Icon.chart },
      { id: "addvisit",  label: "Nouvelle visite",   icon: Icon.plus },
      { id: "patients",  label: "Mes patients",      icon: Icon.users, badge: myPatients.length },
    ],
    patient: [
      { id: "dashboard", label: "Mon dossier médical", icon: Icon.clock, badge: myHistory.length || undefined },
    ],
  };
  const navItems = navConfig[role] || [];

  // ════════════════════════════════════════════════════════════════════════════
  //  CONNECT SCREEN
  // ════════════════════════════════════════════════════════════════════════════
  if (!account) return (
    <div className="min-h-screen bg-[#030712] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-sky-500/5 rounded-full blur-3xl pointer-events-none"/>
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"/>

      {/* Grid overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(148,163,184,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.03) 1px, transparent 1px)",
        backgroundSize: "48px 48px"
      }}/>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-sky-500 to-cyan-600 mb-5 shadow-2xl shadow-sky-500/30 animate-pulse-slow">
            <span className="text-3xl">🏥</span>
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight mb-2">
            eHealth<span className="text-sky-400">Chain</span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed max-w-xs mx-auto">
            Dossiers médicaux sécurisés et immuables sur la blockchain Ethereum
          </p>
        </div>

        {/* Role cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { emoji:"👑", name:"Admin",   desc:"Gère les médecins",    color:"amber" },
            { emoji:"👨‍⚕️", name:"Médecin", desc:"Ajoute des visites",   color:"sky"   },
            { emoji:"🧑", name:"Patient", desc:"Consulte son dossier", color:"emerald"},
          ].map(r => (
            <div key={r.name} className={`rounded-2xl border border-${r.color}-500/15 bg-${r.color}-500/5 p-3 text-center`}>
              <div className="text-2xl mb-1">{r.emoji}</div>
              <div className={`text-xs font-bold text-${r.color}-400 mb-0.5`}>{r.name}</div>
              <div className="text-xs text-slate-500">{r.desc}</div>
            </div>
          ))}
        </div>

        {/* Connect card */}
        <div className="rounded-3xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-7">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            {Icon.chain}
            <span className="font-mono">Réseau Hardhat · Chain ID 31337</span>
          </div>
          <button
            onClick={connect}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-base text-white
              bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400
              shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40
              transition-all active:scale-95"
          >
            {Icon.wallet} Connecter MetaMask
          </button>
          <p className="text-center text-xs text-slate-600 mt-4">
            Votre portefeuille = votre identité sur la blockchain
          </p>
        </div>
      </div>
    </div>
  );

  // ════════════════════════════════════════════════════════════════════════════
  //  MAIN LAYOUT
  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-[#030712] flex text-slate-100" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap');
        @keyframes fade-up { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
        @keyframes pulse-slow { 0%,100%{box-shadow:0 0 30px rgba(14,165,233,0.3)} 50%{box-shadow:0 0 60px rgba(14,165,233,0.6)} }
        .animate-fade-up { animation: fade-up 0.3s ease both }
        .animate-pulse-slow { animation: pulse-slow 3s ease infinite }
        * { box-sizing: border-box }
        ::-webkit-scrollbar { width: 4px }
        ::-webkit-scrollbar-track { background: transparent }
        ::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.15); border-radius: 99px }
        .font-mono { font-family: 'JetBrains Mono', monospace }
      `}</style>

      {/* ── SIDEBAR ─────────────────────────────────────────────────────────── */}
      <aside className="w-60 shrink-0 flex flex-col border-r border-white/5 bg-white/[0.015] sticky top-0 h-screen overflow-hidden">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 flex items-center justify-center text-lg shadow-lg shadow-sky-500/20 shrink-0">
              🏥
            </div>
            <div>
              <div className="font-black text-[15px] text-white leading-none">
                eHealth<span className="text-sky-400">Chain</span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Blockchain Medical</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-auto">
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-2 mb-3">Menu</div>
          {navItems.map(item => (
            <NavItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={page === item.id}
              onClick={() => setPage(item.id)}
              badge={item.badge}
            />
          ))}
        </nav>

        {/* User panel */}
        <div className="px-3 py-4 border-t border-white/5">
          {/* Role badge */}
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border mb-3 ${roleBg}`}>
            <span className="text-base">{roleEmoji}</span>
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-bold ${roleColor}`}>{roleLabel}</div>
              {doctorInfo && <div className="text-xs text-slate-500 truncate">Dr. {doctorInfo.name}</div>}
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-lg shadow-emerald-400/50"/>
          </div>

          {/* Address */}
          <div className="rounded-xl bg-black/30 border border-white/5 p-2.5">
            <div className="text-[10px] text-slate-500 mb-1.5 font-semibold uppercase tracking-wider">Compte actif</div>
            <div className="font-mono text-[11px] text-slate-400 break-all leading-relaxed">{account}</div>
          </div>

          {/* Contract */}
          <div className="rounded-xl bg-black/20 border border-white/5 p-2.5 mt-2">
            <div className="text-[10px] text-slate-500 mb-1 font-semibold uppercase tracking-wider flex items-center gap-1">
              {Icon.chain} Contrat
            </div>
            <div className="font-mono text-[10px] text-sky-500/70">{short(CONTRACT_ADDRESS)}</div>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-auto p-8 relative">
        {/* Ambient top glow */}
        <div className="fixed top-0 right-0 w-[600px] h-[300px] bg-sky-500/[0.03] blur-3xl pointer-events-none"/>

        <Toast msg={msg}/>

        {/* ════════════════════════════════════════════════════════
            OWNER — DASHBOARD
        ════════════════════════════════════════════════════════ */}
        {role === "owner" && page === "dashboard" && (
          <div className="animate-fade-up">
            <div className="mb-7">
              <h1 className="text-2xl font-black text-white mb-1">Tableau de bord</h1>
              <p className="text-slate-400 text-sm">Vue d'ensemble de la plateforme eHealthChain</p>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-8">
              <StatCard icon={Icon.steth}  label="Total médecins"    value={doctorList.length}  accent="from-sky-500/10"     />
              <StatCard icon={Icon.check}  label="Médecins actifs"   value={activeDoctors}       accent="from-emerald-500/10" />
              <StatCard icon={Icon.ban}    label="Accès révoqués"    value={revokedDoctors}      accent="from-red-500/10"     />
              <StatCard icon={Icon.shield} label="Réseau"            value="Local"               accent="from-amber-500/10"   sub="Hardhat · 31337"/>
            </div>

            <div className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="font-bold text-white flex items-center gap-2">{Icon.steth} Médecins récents</div>
                <button onClick={() => setPage("doctors")} className="text-xs text-sky-400 hover:text-sky-300 font-semibold transition-colors">
                  Voir tous →
                </button>
              </div>
              {doctorList.length === 0
                ? <Empty title="Aucun médecin enregistré" sub="Ajoutez votre premier médecin via le menu"/>
                : doctorList.slice(-5).reverse().map((d, i) => (
                  <div key={i} className="flex items-center gap-4 px-6 py-3.5 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors last:border-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold text-sm shrink-0">
                      {initials(d.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-white">Dr. {d.name}</p>
                      <p className="text-xs text-slate-500">{d.specialty || "Généraliste"}</p>
                    </div>
                    <div className="font-mono text-xs text-slate-500">{short(d.addr)}</div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${d.active ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                      {d.active ? "Actif" : "Révoqué"}
                    </span>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            OWNER — DOCTORS LIST
        ════════════════════════════════════════════════════════ */}
        {role === "owner" && page === "doctors" && (
          <div className="animate-fade-up">
            <div className="flex items-start justify-between mb-7">
              <div>
                <h1 className="text-2xl font-black text-white mb-1">Liste des médecins</h1>
                <p className="text-slate-400 text-sm">{doctorList.length} médecin(s) · {activeDoctors} actif(s)</p>
              </div>
              <button onClick={() => setPage("register")}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm transition-all shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40">
                {Icon.plus} Ajouter
              </button>
            </div>

            {doctorList.length === 0
              ? <div className="rounded-2xl border border-white/5 bg-white/[0.02]"><Empty title="Aucun médecin" sub="Cliquez sur Ajouter pour enregistrer le premier médecin"/></div>
              : (
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden">
                  {/* Table header */}
                  <div className="grid gap-4 px-6 py-3 border-b border-white/5 bg-black/20 text-[10px] font-bold text-slate-500 uppercase tracking-widest"
                    style={{ gridTemplateColumns: "2.5rem 1fr 1fr 1fr auto auto" }}>
                    <div/><div>Médecin</div><div>Spécialité</div><div>Adresse</div><div>Statut</div><div>Action</div>
                  </div>
                  {doctorList.map((d, i) => (
                    <div key={i}
                      className="grid gap-4 items-center px-6 py-4 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors last:border-0 animate-fade-up"
                      style={{ gridTemplateColumns: "2.5rem 1fr 1fr 1fr auto auto", animationDelay: `${i*0.04}s` }}
                    >
                      <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold text-sm">
                        {initials(d.name)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-white">Dr. {d.name}</p>
                      </div>
                      <div className="text-sm text-slate-400">{d.specialty || "—"}</div>
                      <div className="font-mono text-xs text-sky-500/80">{short(d.addr)}</div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap
                        ${d.active ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                        {d.active ? "● Actif" : "○ Révoqué"}
                      </span>
                      <div>
                        {d.active && (
                          <button onClick={() => doRevokeDoctor(d.addr)} disabled={loading}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                              bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all disabled:opacity-40">
                            {loading ? <Spin/> : Icon.ban} Révoquer
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            OWNER — REGISTER DOCTOR
        ════════════════════════════════════════════════════════ */}
        {role === "owner" && page === "register" && (
          <div className="animate-fade-up max-w-xl">
            <div className="mb-7">
              <h1 className="text-2xl font-black text-white mb-1">Enregistrer un médecin</h1>
              <p className="text-slate-400 text-sm">Ajoutez un nouveau médecin à la plateforme</p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-7 space-y-5">
              <Input label="Adresse Ethereum *" placeholder="0x..." value={regAddr} onChange={setRegAddr} icon={Icon.wallet} mono/>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Nom complet *" placeholder="Dr. Ahmed Benali" value={regName} onChange={setRegName}/>
                <Input label="Spécialité" placeholder="Cardiologie, ORL..." value={regSpec} onChange={setRegSpec}/>
              </div>

              <div className="pt-2 border-t border-white/5">
                <button onClick={doRegisterDoctor} disabled={loading}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm
                    transition-all shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? <Spin/> : Icon.plus} Enregistrer sur la blockchain
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            DOCTOR — DASHBOARD
        ════════════════════════════════════════════════════════ */}
        {role === "doctor" && page === "dashboard" && (
          <div className="animate-fade-up">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-sky-500/10 text-sky-400 flex items-center justify-center text-2xl font-black border border-sky-500/20">
                {doctorInfo ? initials(doctorInfo.name) : "DR"}
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">
                  Bonjour, Dr. {doctorInfo?.name || short(account)}
                </h1>
                <p className="text-slate-400 text-sm mt-0.5">
                  {doctorInfo?.specialty || "Médecin"} · <span className="font-mono">{short(account)}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-8">
              <StatCard icon={Icon.users}  label="Patients suivis"   value={myPatients.length}  accent="from-sky-500/10"/>
              <StatCard icon={Icon.clock}  label="Dernière visite"   value={patientHistory.length ? fmtShort(patientHistory[patientHistory.length-1]?.timestamp) : "—"} accent="from-emerald-500/10"/>
              <StatCard icon={Icon.shield} label="Statut"            value="Actif" sub="Médecin enregistré" accent="from-emerald-500/10"/>
            </div>

            {/* Recent patients */}
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="font-bold text-white flex items-center gap-2">{Icon.users} Derniers patients consultés</div>
                <button onClick={() => setPage("patients")} className="text-xs text-sky-400 hover:text-sky-300 font-semibold">Voir tous →</button>
              </div>
              {myPatients.length === 0
                ? <Empty title="Aucun patient encore" sub="Ajoutez votre première visite"/>
                : myPatients.slice(-5).reverse().map((addr, i) => (
                  <button key={i}
                    className="w-full flex items-center gap-4 px-6 py-3.5 border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors last:border-0 text-left"
                    onClick={() => { loadPatientHistory(addr); setPage("patients"); }}>
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                      P{myPatients.length - i}
                    </div>
                    <div className="font-mono text-xs text-slate-400 flex-1">{addr}</div>
                    <span className="text-sky-400 text-xs flex items-center gap-1 font-medium">Voir dossier {Icon.chevron}</span>
                  </button>
                ))
              }
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            DOCTOR — ADD VISIT
        ════════════════════════════════════════════════════════ */}
        {role === "doctor" && page === "addvisit" && (
          <div className="animate-fade-up max-w-2xl">
            <div className="mb-7">
              <h1 className="text-2xl font-black text-white mb-1">Nouvelle visite</h1>
              <p className="text-slate-400 text-sm">Enregistrez une consultation patient sur la blockchain</p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-7 space-y-5">
              <Input label="Adresse Ethereum du patient *" placeholder="0x..." value={patientAddr} onChange={setPatientAddr} icon={Icon.search} mono/>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Diagnostic *" placeholder="Grippe, Hypertension..." value={diagnosis} onChange={setDiagnosis}/>
                <Input label="Prescription *" placeholder="Paracétamol 1g 3×/jour..." value={prescription} onChange={setPrescription}/>
              </div>
              <Textarea label="Notes cliniques" placeholder="Observations, recommandations, suivi prévu..." value={notes} onChange={setNotes}/>

              {/* Info box */}
              <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-500/5 border border-sky-500/15 text-xs text-sky-300/70">
                {Icon.chain}
                <span>Cette visite sera <strong className="text-sky-300">immuable</strong> une fois enregistrée sur la blockchain. Vérifiez les informations avant de confirmer.</span>
              </div>

              <div className="pt-1 border-t border-white/5">
                <button onClick={doAddVisit} disabled={loading}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400
                    text-white font-bold text-sm transition-all shadow-lg shadow-sky-500/25 disabled:opacity-50">
                  {loading ? <Spin/> : Icon.plus} Enregistrer sur la blockchain
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            DOCTOR — MY PATIENTS
        ════════════════════════════════════════════════════════ */}
        {role === "doctor" && page === "patients" && (
          <div className="animate-fade-up">
            <div className="mb-7">
              <h1 className="text-2xl font-black text-white mb-1">Mes patients</h1>
              <p className="text-slate-400 text-sm">{myPatients.length} patient(s) suivi(s)</p>
            </div>

            <div className="grid gap-6" style={{ gridTemplateColumns: "280px 1fr" }}>
              {/* Patient list */}
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden h-fit sticky top-8">
                <div className="px-4 py-3.5 border-b border-white/5 font-semibold text-sm text-white">
                  Liste des patients
                </div>
                {myPatients.length === 0
                  ? <Empty title="Aucun patient" sub=""/>
                  : myPatients.map((addr, i) => (
                    <button key={i}
                      className={`w-full flex items-center gap-3 px-4 py-3 border-b border-white/[0.04] last:border-0 text-left transition-all
                        ${selectedPatient === addr ? "bg-sky-500/10 border-l-2 border-l-sky-500" : "hover:bg-white/[0.03]"}`}
                      onClick={() => loadPatientHistory(addr)}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0
                        ${selectedPatient===addr ? "bg-sky-500/20 text-sky-400" : "bg-white/5 text-slate-400"}`}>
                        P{i+1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-slate-400 truncate">{short(addr)}</div>
                        {selectedPatient === addr && <div className="text-xs text-sky-400 font-semibold mt-0.5">Sélectionné</div>}
                      </div>
                    </button>
                  ))
                }
              </div>

              {/* History panel */}
              <div>
                {!selectedPatient ? (
                  <div className="rounded-2xl border border-white/5 bg-white/[0.02]">
                    <Empty title="Sélectionnez un patient" sub="Cliquez sur un patient pour afficher son historique médical"/>
                  </div>
                ) : loading ? (
                  <div className="rounded-2xl border border-white/5 bg-white/[0.02] flex items-center justify-center py-20">
                    <div className="text-center text-slate-500">
                      <Spin/> <span className="ml-3 text-sm">Chargement...</span>
                    </div>
                  </div>
                ) : (
                  <div className="animate-fade-up">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-bold text-white text-lg">Dossier du patient</h2>
                        <div className="font-mono text-xs text-slate-500 mt-0.5">{selectedPatient}</div>
                      </div>
                      <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                        {patientHistory.length} visite(s)
                      </span>
                    </div>
                    {patientHistory.length === 0
                      ? <div className="rounded-2xl border border-white/5 bg-white/[0.02]"><Empty title="Aucune visite enregistrée" sub="Ce patient n'a pas encore de consultation"/></div>
                      : [...patientHistory].reverse().map((v, i) => <VisitCard key={i} visit={v} idx={patientHistory.length - 1 - i}/>)
                    }
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            PATIENT — MY RECORD
        ════════════════════════════════════════════════════════ */}
        {role === "patient" && page === "dashboard" && (
          <div className="animate-fade-up max-w-3xl">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl">
                🧑
              </div>
              <div>
                <h1 className="text-2xl font-black text-white mb-0.5">Mon Dossier Médical</h1>
                <div className="font-mono text-xs text-slate-500">{account}</div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <StatCard icon={Icon.clock}  label="Visites enregistrées" value={myHistory.length}       accent="from-sky-500/10"/>
              <StatCard icon={Icon.heart}  label="Dernière consultation" value={myHistory.length ? fmtShort(myHistory[myHistory.length-1].timestamp) : "—"} accent="from-rose-500/10"/>
              <StatCard icon={Icon.shield} label="Sécurité"             value="Blockchain" sub="Données immuables" accent="from-emerald-500/10"/>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-white/5 bg-white/[0.02] flex justify-center py-20">
                <Spin/>
              </div>
            ) : myHistory.length === 0 ? (
              <div className="rounded-2xl border border-white/5 bg-white/[0.02]">
                <Empty title="Aucune visite dans votre dossier" sub="Votre médecin n'a pas encore enregistré de consultation"/>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-5">
                  <div className="font-bold text-white text-lg flex items-center gap-2">{Icon.clock} Historique complet</div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                    {myHistory.length} visites
                  </span>
                </div>
                {[...myHistory].reverse().map((v, i) => <VisitCard key={i} visit={v} idx={myHistory.length - 1 - i}/>)}
              </>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
