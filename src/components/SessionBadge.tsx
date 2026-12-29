import { useState } from "react";
import { LogOut, Monitor, UserRound } from "lucide-react";
import { useIdentity } from "../context/IdentityContext";
import { identityService } from "../services/identityService";
import ConfirmDialog from "./ConfirmDialog";

export default function SessionBadge({ hasTemporarySales = false }: { hasTemporarySales?: boolean }) {
  const session = useIdentity();
  const [confirm, setConfirm] = useState(false);
  if (!session) return null;
  return <span className="session-badge">
    <span><UserRound size={14} />{session.operatorName}</span><span><Monitor size={14} />{session.machineName}</span>
    <button type="button" title="Logout / Switch account" aria-label="Logout / Switch account" onClick={() => setConfirm(true)}><LogOut size={15} /></button>
    {confirm && <ConfirmDialog
      tone={hasTemporarySales ? "warning" : "confirmation"}
      message={hasTemporarySales
        ? "Account မှ ထွက်မလား။ မသိမ်းရသေးသော စာရင်းများ ပျောက်သွားပါမည်။"
        : "Account မှ ထွက်မလား။"}
      onCancel={() => setConfirm(false)}
      onConfirm={() => identityService.logout()}
    />}
  </span>;
}
