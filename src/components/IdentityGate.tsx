import { useEffect, useState, type ReactNode } from "react";
import { Goal, LogIn, Monitor, UserRound } from "lucide-react";
import { IdentityContext } from "../context/IdentityContext";
import { identityChanged, identityService, identityStorageKey } from "../services/identityService";
import "../styles/identity.css";

function LoginForm() {
  const bootstrap = identityService.operators().length === 0;
  const machines = identityService.machines();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [machine, setMachine] = useState(() => {
    const preferred = identityService.preferredMachine();
    return machines.some(item => item.id === preferred) ? preferred : machines[0]?.id ?? "";
  });
  const [machineName, setMachineName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <main className="identity-login">
    <form className="identity-login-card" onSubmit={async event => {
      event.preventDefault(); if (busy) return;
      setError(""); setBusy(true);
      try {
        if (bootstrap && password !== repeat) throw new Error("Password နှစ်ခု မတူပါ။");
        if (bootstrap) await identityService.bootstrap(username, password, machineName);
        else await identityService.login(username, password, machine);
      } catch (err) { setError(err instanceof Error ? err.message : "Login ဝင်၍မရပါ။"); }
      finally { setBusy(false); }
    }}>
      <div className="identity-login-brand"><Goal size={30} /><span>Soccer Management</span></div>
      <h1>{bootstrap ? "စတင်အသုံးပြုရန်" : "Login"}</h1>
      <p>{bootstrap ? "ပထမဆုံး စက်ကိုင် account နှင့် ဤစက်အမည်ကို သတ်မှတ်ပါ။" : "စက်ကိုင် account ဖြင့် ဝင်ပါ။"}</p>
      <fieldset disabled={busy}>
        <label><span><UserRound size={16} />User Name</span><input autoFocus required minLength={1} autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} /></label>
        <label>Password<input required minLength={1} type="password" autoComplete={bootstrap ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} /></label>
        {bootstrap && <label>Re-Password<input required minLength={1} type="password" autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} /></label>}
        {bootstrap ? <label><span><Monitor size={16} />Machine Name</span><input required value={machineName} onChange={e => setMachineName(e.target.value)} placeholder="A" /></label>
          : <label><span><Monitor size={16} />စက်အမည်</span><select required value={machine} onChange={e => setMachine(e.target.value)}><option value="" disabled>စက် ရွေးချယ်ပါ</option>{machines.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        {error && <p className="identity-error" role="alert">{error}</p>}
        <button type="submit" className="identity-primary"><LogIn size={17} />{busy ? "ခဏစောင့်ပါ…" : bootstrap ? "သိမ်းပြီး ဝင်ရန်" : "ဝင်ရန်"}</button>
      </fieldset>
    </form>
  </main>;
}

export default function IdentityGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    try { identityService.operators(); return { session: identityService.getSession(), error: "" }; }
    catch { return { session: null, error: "စက်ကိုင်စာရင်းကို ဖတ်၍မရပါ။" }; }
  });
  useEffect(() => {
    function refresh() {
      try { identityService.operators(); setState({ session: identityService.getSession(), error: "" }); }
      catch { setState({ session: null, error: "စက်ကိုင်စာရင်းကို ဖတ်၍မရပါ။" }); }
    }
    window.addEventListener(identityChanged, refresh);
    function onStorage(event: StorageEvent) { if (event.key === identityStorageKey || event.key === null) refresh(); }
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(identityChanged, refresh); window.removeEventListener("storage", onStorage); };
  }, []);
  if (state.error) return <p className="identity-error" role="alert">{state.error}</p>;
  return state.session ? <IdentityContext.Provider key={`${state.session.operatorId}/${state.session.machineId}`} value={state.session}>{children}</IdentityContext.Provider> : <LoginForm />;
}
