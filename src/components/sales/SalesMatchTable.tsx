import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Plus,
  Minus,
  Check,
  X,
} from "lucide-react";

export default function SalesMatchTable() {
  return (
    <div className="sales-match-panel">

      <div className="sales-table-scroll">
        <table className="sales-table sales-match-table">
          <colgroup>
            <col style={{ width: "15px" }} />
            <col style={{ width: "55px" }} />
            <col style={{ width: "55px" }} />
            <col style={{ width: "110px" }} />
            <col style={{ width: "110px" }} />
            <col style={{ width: "45px" }} />
            <col style={{ width: "40px" }} />
            <col style={{ width: "40px" }} />
            <col style={{ width: "75px" }} />
            <col style={{ width: "85px" }} />
            <col style={{ width: "35px" }} />
          </colgroup>

          <thead>
            <tr>
              <th></th>
              <th>Time</th>
              <th>HDP</th>
              <th>Home Team</th>
              <th>Away Team</th>
              <th>O/U</th>
              <th>Over</th>
              <th>Under</th>
              <th>Body Extra</th>
              <th>Total Goal E...</th>
              <th>G</th>
            </tr>
          </thead>

          <tbody></tbody>
        </table>
      </div>

      <div className="sales-record-navigation">

        <button disabled title="First record">
          <ChevronsLeft />
        </button>

        <button disabled title="Previous record">
          <ChevronLeft />
        </button>

        <span>Record 0 of 0</span>

        <button disabled title="Next record">
          <ChevronRight />
        </button>

        <button disabled title="Last record">
          <ChevronsRight />
        </button>

        <button disabled title="Add record">
          <Plus />
        </button>

        <button disabled title="Remove record">
          <Minus />
        </button>

        <button disabled title="Confirm">
          <Check />
        </button>

        <button disabled title="Cancel">
          <X />
        </button>

      </div>

    </div>
  );
}