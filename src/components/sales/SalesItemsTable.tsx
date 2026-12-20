export default function SalesItemsTable() {
  return (
    <div className="sales-items-panel">

      <div className="sales-items-top-strip" />

      <div className="sales-table-scroll">
        <table className="sales-table sales-items-table">
          <colgroup>
            <col style={{ width: "15px" }} />
            <col style={{ width: "45px" }} />
            <col style={{ width: "40%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "22px" }} />
            <col style={{ width: "45px" }} />
            <col style={{ width: "38px" }} />
            <col style={{ width: "40px" }} />
            <col style={{ width: "42px" }} />
            <col style={{ width: "40px" }} />
          </colgroup>

          <thead>
            <tr>
              <th></th>
              <th>Type</th>
              <th>Match</th>
              <th>Team</th>
              <th>...</th>
              <th>Unit</th>
              <th>Odd</th>
              <th>HDP</th>
              <th>Curr...</th>
              <th>Dis...</th>
            </tr>
          </thead>

          <tbody></tbody>
        </table>
      </div>

      <div className="sales-items-total">
        <span>0</span>
      </div>

    </div>
  );
}