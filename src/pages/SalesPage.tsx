import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

import SalesForm from "../components/sales/SalesForm";
import SalesItemsTable from "../components/sales/SalesItemsTable";
import SalesMatchTable from "../components/sales/SalesMatchTable";
import SalesActions from "../components/sales/SalesActions";

import "../styles/sales.css";

export default function SalesPage() {
  const navigate = useNavigate();

  return (
    <section className="sales-page">

      <header className="sales-title-bar">
        <span>Sale</span>

        <button
          type="button"
          aria-label="Close Sales"
          onClick={() => navigate("/")}
        >
          <X size={15} />
        </button>
      </header>

      <SalesForm />

      <div className="sales-workspace">

        <div className="sales-left-panel">
          <SalesItemsTable />
          <SalesActions />
        </div>

        <div className="sales-right-panel">
          <SalesMatchTable />
        </div>

      </div>

    </section>
  );
}