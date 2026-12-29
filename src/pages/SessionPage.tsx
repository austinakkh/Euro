import { useState } from "react";
import { CircleX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import { useIdentity } from "../context/IdentityContext";
import { identityService } from "../services/identityService";
import "../styles/session-report.css";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "short" });
const time = new Intl.DateTimeFormat("en-US", { timeStyle: "medium", hour12: true });

export default function SessionPage() {
  const session = useIdentity();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const start = session?.startedAt;
  return <main className="session-report" aria-label="Session">
    <div className="session-grid">
      <table aria-label="Session">
        <thead><tr>
          <th aria-label="Current" /><th>စက်အမည်</th><th>အသုံးပြုသူ</th>
          <th>စတင်အသုံးပြုချိန်</th><th>End Session</th>
        </tr></thead>
        <tbody>{session && <tr>
          <td aria-hidden="true">▸</td>
          <td>{session.machineName}</td><td>{session.operatorName}</td>
          <td>{start === undefined ? "—" : `${date.format(start)} ${time.format(start)}`}</td>
          <td><button onClick={() => setConfirm(true)}>End Session</button></td>
        </tr>}</tbody>
      </table>
    </div>
    <footer><button onClick={() => navigate("/")}><CircleX size={23} />Exit</button></footer>
    {confirm && <ConfirmDialog tone="warning"
      message="လက်ရှိ Session ကို အဆုံးသတ်ပြီး အကောင့်မှ ထွက်မလား။"
      onCancel={() => setConfirm(false)} onConfirm={() => identityService.logout()} />}
  </main>;
}
