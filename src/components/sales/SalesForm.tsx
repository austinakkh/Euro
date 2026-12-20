type NumberFieldProps = {
  value?: string;
  label: string;
  readOnly?: boolean;
};

function NumberField({
  value = "0",
  label,
  readOnly = false,
}: NumberFieldProps) {
  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      defaultValue={value}
      readOnly={readOnly}
      className="sales-number"
    />
  );
}

export default function SalesForm() {
  return (
    <div className="sales-form-scroll">
      <div className="sales-form">

        {/* Customer, Match and Team */}

        <div className="sales-form-group sales-customer-group">
          <div className="sales-field">
            <label htmlFor="sales-customer">ထိုးသား/ဒိုင်</label>

            <div className="sales-inline">
              <select id="sales-customer">
                <option>$CASH</option>
              </select>

              <button
                type="button"
                className="sales-more-button"
                disabled
              >
                ...
              </button>
            </div>
          </div>

          <div className="sales-field">
            <label htmlFor="sales-match">ပွဲစဉ်</label>

            <select id="sales-match">
              <option value=""></option>
            </select>
          </div>

          <div className="sales-field">
            <label htmlFor="sales-team">အသင်း</label>

            <select id="sales-team">
              <option value=""></option>
            </select>
          </div>
        </div>

        {/* Odds, Units and Type */}

        <div className="sales-form-group sales-odds-group">
          <div className="sales-field">
            <span>ဈေး</span>

            <div className="sales-inline sales-odds-fields">
              <NumberField label="Price 1" />
              <NumberField label="Price 2" />
              <NumberField label="Price 3" value="1" />
            </div>
          </div>

          <div className="sales-field">
            <span>ယူနစ်</span>

            <div className="sales-inline">
              <NumberField label="Unit 1" />
              <NumberField label="Unit 2" />
            </div>
          </div>

          <div className="sales-field">
            <label htmlFor="sales-type">Type:</label>

            <select id="sales-type">
              <option value=""></option>
            </select>
          </div>
        </div>

        {/* Totals */}

        <div className="sales-form-group sales-total-group">
          <div className="sales-field">
            <span>ယူနစ်ပေါင်း:</span>
            <NumberField label="Total units" readOnly />
          </div>

          <div className="sales-field">
            <span>ပမာဏ</span>
            <NumberField
              label="Amount"
              value="0.00"
              readOnly
            />
          </div>

          <div className="sales-field">
            <span>ပေးငွေ</span>
            <NumberField label="Payment" />
          </div>
        </div>

        {/* Balance, Body and Goal */}

        <div className="sales-form-group sales-balance-group">
          <div className="sales-field">
            <span>ကျန်ငွေ</span>

            <NumberField
              label="Balance"
              value="0.00"
              readOnly
            />
          </div>

          <div className="sales-field">
            <span>ကော်</span>
            <NumberField label="Commission" readOnly />
          </div>

          <div className="sales-body-goal">
            <span>Body :</span>
            <NumberField label="Body" />

            <span>Goal :</span>
            <NumberField label="Goal" />
          </div>
        </div>

        {/* Checkbox */}

        <div className="sales-checkbox-group">
          <label>
            <input type="checkbox" />
            <span>အဆင့်</span>
          </label>
        </div>

        {/* Phone Sales and Ledger */}

        <div className="sales-shortcuts">
          <button type="button" disabled>
            ဖုန်းအရောင်း
          </button>

          <button type="button" disabled>
            Ledger
          </button>
        </div>

      </div>
    </div>
  );
}