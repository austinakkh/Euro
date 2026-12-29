import { lazy, Suspense, useState } from "react";

import { HashRouter, Routes, Route } from "react-router-dom";

import { ScheduleContext } from "./context/ScheduleContext";
import { scheduleService } from "./services/scheduleService";
import MainLayout from "./layouts/MainLayout";
import HomePage from "./pages/HomePage";
import PlaceholderPage from "./pages/PlaceholderPage";

const TeamPage = lazy(() => import("./pages/TeamPage"));

const LeaguePage = lazy(() => import("./pages/LeaguePage"));

const SaleLogPage = lazy(() => import("./pages/SaleLogPage"));
const SlipsPage = lazy(() => import("./pages/SlipsPage"));
const SalesPage = lazy(() => import("./pages/SalesPage"));

const ResultsPage = lazy(() => import("./pages/ResultsPage"));
const MatchPage = lazy(() => import("./pages/MatchPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const MatchReportPage = lazy(() => import("./pages/MatchReportPage"));
const ExtraUnitsPage = lazy(() => import("./pages/ExtraUnitsPage"));
const SessionPage = lazy(() => import("./pages/SessionPage"));
const CleanupPage = lazy(() => import("./pages/CleanupPage"));
const PrinterPage = lazy(() => import("./pages/PrinterPage"));
const SalesChangePage = lazy(() => import("./pages/SalesChangePage"));
const IdentitySetupPage = lazy(() => import("./pages/IdentitySetupPage"));

const placeholderRoutes = [
  {
    path: "schedules",
    title: "Schedule Management",
  },
  {
    path: "schedules/new",
    title: "အပတ်စဉ်သစ်",
  },


  {
    path: "customers",
    title: "ထိုးသားများ",
  },
  {
    path: "commissions",
    title: "ကော်မရှင်",
  },
  {
    path: "messages",
    title: "စာတိုရန်",
  },
  {
    path: "reports/matches",
    title: "Match Report",
  },
  {
    path: "settings",
    title: "General Settings",
  },
  {
    path: "database",
    title: "Database",
  },
  {
    path: "settings/appearance",
    title: "Appearance",
  },
  {
    path: "settings/connection",
    title: "Set Connection",
  },
  {
    path: "settings/language",
    title: "Change Language",
  },
  {
    path: "settings/money",
    title: "Money In/Out",
  },
  {
  path: "team-leagues",
  title: "အသင်း နှင့် လိဂ်",
},
{
  path: "settings/web-address",
  title: "Web Address",
},
{
  path: "countries",
  title: "Country",
},
];

export default function App() {
  const [unitPrice, setUnitPrice] = useState("100");
  const [scheduleDate, setScheduleDate] = useState(() => scheduleService.getLatest()?.date ?? "");
  return (
    <ScheduleContext.Provider value={{ scheduleDate, setScheduleDate, unitPrice, setUnitPrice }}><HashRouter>
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
  <Route path="reports/audit-log" element={<SaleLogPage />} />
  <Route path="slips" element={<SlipsPage />} />
  <Route path="sales" element={<SalesPage />} />

  <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />

            <Route path="teams" element={<TeamPage />} />
            <Route path="operators" element={<IdentitySetupPage key="operators" kind="operators" />} />
            <Route path="users" element={<IdentitySetupPage key="operators" kind="operators" />} />
            <Route path="computers" element={<IdentitySetupPage key="machines" kind="machines" />} />
            <Route path="reports/summary" element={<ReportsPage />} />
            <Route path="reports/customers" element={<ReportsPage key="bettor" bettor />} />
            <Route path="reports/competitions" element={<MatchReportPage key={scheduleDate} />} />
            <Route path="reports/message-extra-units" element={<ExtraUnitsPage key={scheduleDate} />} />
            <Route path="reports/session" element={<SessionPage />} />
            <Route path="settings/cleanup" element={<CleanupPage />} />
            <Route path="settings/printer" element={<PrinterPage />} />
            <Route path="reports/sales" element={<SalesChangePage key={scheduleDate} />} />

            <Route path="leagues" element={<LeaguePage />} />

            <Route path="matches" element={<MatchPage />} />
<Route path="results" element={<ResultsPage />} />

            {placeholderRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={<PlaceholderPage title={route.title} />}
              />
            ))}

            <Route
              path="*"
              element={<PlaceholderPage title="Page Not Found" />}
            />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter></ScheduleContext.Provider>
  );
}



