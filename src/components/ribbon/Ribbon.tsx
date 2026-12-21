import { lazy, Suspense } from "react";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useEffect, useRef } from "react";
import { scheduleService } from "../../services/scheduleService";

import {
    BadgeDollarSign,
    BadgePercent,
    Banknote,
    ClipboardCheck,
    Contact,
    DatabaseZap,
    FileLock,
    FilePenLine,
    Files,
    FileText,
    Flag,
    FolderPlus,
    Globe,
    Goal,
    Home,
    MessageSquare,
    MessageSquareText,
    Monitor,
    Printer,
    Server,
    Settings,
    Trophy,
    UserCog,
    UserRound,
    Users,
    Wrench
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

type RibbonTab = "Home" | "Reports" | "Settings" | "Other Setup";

type RibbonItem = {
  label: string;
  path: string;
  icon: LucideIcon;
};

type RibbonGroup = RibbonItem[];

const tabIcons: Record<RibbonTab, LucideIcon> = {
  Home: Home,
  Reports: FileText,
  Settings: Wrench,
  "Other Setup": Settings,
};

const homeGroups: RibbonGroup[] = [
  [
    {
      label: "အသင်းများ",
      path: "/teams",
      icon: Users,
    },
    {
      label: "ပွဲစဉ်များ",
      path: "/matches",
      icon: Goal,
    },
    {
      label: "ဂိုးရလဒ်များ",
      path: "/results",
      icon: ClipboardCheck,
    },
  ],
  [
    {
      label: "အရောင်း",
      path: "/sales",
      icon: BadgeDollarSign,
    },
    {
      label: "စလစ်များ",
      path: "/slips",
      icon: FilePenLine,
    },
  ],
  [
    {
      label: "ထိုးသားများ",
      path: "/customers",
      icon: UserRound,
    },
    {
      label: "ကော်မရှင်",
      path: "/commissions",
      icon: BadgePercent,
    },
  ],
  [
    {
      label: "စက်ကိုင်များ",
      path: "/operators",
      icon: UserCog,
    },
    {
      label: "စက်များ",
      path: "/computers",
      icon: Monitor,
    },
  ],
  [
    {
      label: "စာတိုရန်",
      path: "/messages",
      icon: MessageSquare,
    },
  ],
];

const otherTabs: Record<Exclude<RibbonTab, "Home">, RibbonGroup[]> = {
  Reports: [
    [
      {
        label: "စာရင်းချုပ်",
        path: "/reports/summary",
        icon: Files,
      },
      {
        label: "ထိုးသား စာရင်း",
        path: "/reports/customers",
        icon: Contact,
      },
      {
        label: "ပြိုင်ပွဲစာရင်း",
        path: "/reports/competitions",
        icon: FileText,
      },
    ],
    [
      {
        label: "ပြင်ဖျက်မှတ်တမ်း",
        path: "/reports/audit-log",
        icon: FileLock,
      },
    ],
    [
      {
        label: "Message Extra Units",
        path: "/reports/message-extra-units",
        icon: MessageSquareText,
      },
    ],
    [
      {
        label: "Session",
        path: "/reports/session",
        icon: Users,
      },
    ],
    [
      {
        label: "အရောင်းစာရင်း",
        path: "/reports/sales",
        icon: FilePenLine,
      },
    ],
  ],

  Settings: [
    [
      {
        label: "Appearance",
        path: "/settings/appearance",
        icon: Settings,
      },
    ],
    [
      {
        label: "ပုံနှိပ်စက်",
        path: "/settings/printer",
        icon: Printer,
      },
    ],
    [
      {
        label: "Set Connection",
        path: "/settings/connection",
        icon: Server,
      },
      {
        label: "ဖိုင်ရှင်း",
        path: "/settings/cleanup",
        icon: DatabaseZap,
      },
    ],
    [
      {
        label: "Change Language",
        path: "/settings/language",
        icon: Flag,
      },
    ],
    [
      {
        label: "Money In/Out",
        path: "/settings/money",
        icon: Banknote,
      },
    ],
  ],

  "Other Setup": [
    [
      {
        label: "အသင်း နှင့် လိဂ်",
        path: "/team-leagues",
        icon: Users,
      },
      {
        label: "လိဂ်များ",
        path: "/leagues",
        icon: Trophy,
      },
    ],
    [
      {
        label: "Web Address",
        path: "/settings/web-address",
        icon: Globe,
      },
    ],
    [
      {
        label: "Country",
        path: "/countries",
        icon: Flag,
      },
    ],
  ],
};

const CustomerDialog = lazy(() => import("../customers/CustomerDialog"));
const DiscountDialog = lazy(() => import("../commissions/DiscountDialog"));

const tabs: RibbonTab[] = ["Home", "Reports", "Settings", "Other Setup"];

function RibbonButton({ item }: { item: RibbonItem }) {
  const Icon = item.icon;
  const [discountOpen, setDiscountOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  if (item.path === "/customers") {
    return <><button type="button" className="ribbon-button" title={item.label} onClick={() => setCustomerOpen(true)}><Icon size={32} strokeWidth={1.8} aria-hidden="true" /><span className="ribbon-label">{item.label}</span></button>{customerOpen && <Suspense fallback={null}><CustomerDialog onClose={() => setCustomerOpen(false)} /></Suspense>}</>;
  }
  if (item.path === "/commissions") {
    return <><button type="button" className="ribbon-button" title={item.label} onClick={() => setDiscountOpen(true)}><Icon size={32} strokeWidth={1.8} aria-hidden="true" /><span className="ribbon-label">{item.label}</span></button>{discountOpen && <Suspense fallback={null}><DiscountDialog onClose={() => setDiscountOpen(false)} /></Suspense>}</>;
  }

  return (
    <NavLink
      to={item.path}
      end
      title={item.label}
      className={({ isActive }) =>
        `ribbon-button ${isActive ? "selected" : ""}`
      }
    >
      <Icon size={32} strokeWidth={1.8} aria-hidden="true" />

      <span className="ribbon-label">{item.label}</span>
    </NavLink>
  );
}

function RibbonGroupView({ items }: { items: RibbonGroup }) {
  return (
    <div className="ribbon-group">
      {items.map((item) => (
        <RibbonButton key={item.path} item={item} />
      ))}
    </div>
  );
}

type RibbonProps = {
  unitPrice: string;
  setUnitPrice: (value: string) => void;
  scheduleDate: string;
  setScheduleDate: (date: string) => void;
};

export default function Ribbon({
  unitPrice, setUnitPrice,
  scheduleDate,
  setScheduleDate,
}: RibbonProps) {
  const [activeTab, setActiveTab] = useState<RibbonTab>("Home");

  const [schedules, setSchedules] = useState(
  () => scheduleService.getAll()
);

const [newScheduleDate, setNewScheduleDate] = useState("");
const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
const [scheduleError, setScheduleError] = useState("");

const scheduleDialogRef = useRef<HTMLDialogElement>(null);

useEffect(() => {
  const dialog = scheduleDialogRef.current;

  if (!dialog) return;

  if (scheduleDialogOpen && !dialog.open) {
    dialog.showModal();
  } else if (!scheduleDialogOpen && dialog.open) {
    dialog.close();
  }
}, [scheduleDialogOpen]);

function openScheduleDialog() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  setNewScheduleDate(`${year}-${month}-${day}`);
  setScheduleError("");
  setScheduleDialogOpen(true);
}

function saveSchedule() {
  try {
    const created = scheduleService.create(newScheduleDate);

    setSchedules(scheduleService.getAll());
    setScheduleDate(created.date);
    setScheduleDialogOpen(false);
    setScheduleError("");
  } catch (error) {
    setScheduleError(
      error instanceof Error
        ? error.message
        : "Unable to create schedule."
    );
  }
}



  return (
    <nav className="ribbon" aria-label="Application menu">
      <div className="ribbon-tabs">
        {tabs.map((tab) => {
          const Icon = tabIcons[tab];

          return (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              className={`ribbon-tab ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{tab}</span>
            </button>
          );
        })}
      </div>

      <div className="ribbon-toolbar">
        {activeTab === "Home" ? (
          <>
            <div className="ribbon-group">
              <button
  type="button"
  className="ribbon-button"
  onClick={openScheduleDialog}
>
  <FolderPlus size={32} strokeWidth={1.8} />

  <span className="ribbon-label">
    အပတ်စဉ်သစ်
  </span>
</button>
            </div>

            <div className="ribbon-group ribbon-fields">
              <div className="ribbon-field">
                <label htmlFor="schedule-date">အပတ်စဉ်</label>

                <select
  id="schedule-date"
  value={scheduleDate}
  onChange={(event) => setScheduleDate(event.target.value)}
>
  {schedules.length === 0 && (
    <option value=""></option>
  )}

  {schedules.map((schedule) => (
    <option
      key={schedule.date}
      value={schedule.date}
    >
      {schedule.date.split("-").reverse().join("/")}
    </option>
  ))}
</select>
              </div>

              <div className="ribbon-field">
                <label htmlFor="unit-price">ယူနစ်ဈေး</label>

                <input
                  id="unit-price"
                  type="number"
                  min="0"
                  step="any"
                  value={unitPrice}
                  onChange={(event) => setUnitPrice(event.target.value)}
                />
              </div>
            </div>

            {homeGroups.map((group, index) => (
              <RibbonGroupView key={index} items={group} />
            ))}
          </>
        ) : (
          otherTabs[activeTab].map((group, index) => (
            <RibbonGroupView key={index} items={group} />
          ))
        )}
      </div>
      <dialog
  ref={scheduleDialogRef}
  className="schedule-dialog"
  onCancel={(event) => {
    event.preventDefault();
    setScheduleDialogOpen(false);
  }}
>
  <div className="schedule-dialog-header">
    အပတ်စဉ်သစ်
  </div>

  <form
    onSubmit={(event) => {
      event.preventDefault();
      saveSchedule();
    }}
  >
    <div className="schedule-dialog-body">
      <label htmlFor="new-schedule-date">
        အပတ်စဉ်
      </label>

      <input
        id="new-schedule-date"
        type="date"
        required
        value={newScheduleDate}
        onChange={(event) => {
          setNewScheduleDate(event.target.value);
          setScheduleError("");
        }}
      />

      {scheduleError && (
        <div className="schedule-error" role="alert">
          {scheduleError}
        </div>
      )}
    </div>

    <div className="schedule-dialog-actions">
      <button
        type="button"
        onClick={() => setScheduleDialogOpen(false)}
      >
        Cancel
      </button>

      <button
        type="submit"
        className="schedule-save-button"
      >
        Save
      </button>
    </div>
  </form>
</dialog>
    </nav>
  );
}



