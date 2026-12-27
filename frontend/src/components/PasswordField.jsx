import { useState } from "react";

export default function PasswordField({ id, name, value, onChange, autoComplete, required = false, minLength, maxLength, placeholder, showToggleOnManualEntry = false }) {
  const [visible, setVisible] = useState(false);
  const [manualEntry, setManualEntry] = useState(false);

  return (
    <div className="password-input-wrap">
      <input
        id={id}
        type={visible ? "text" : "password"}
        name={name}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        placeholder={placeholder}
        onKeyDown={(event) => {
          if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") setManualEntry(true);
        }}
        onPaste={() => setManualEntry(true)}
        onBeforeInput={() => setManualEntry(true)}
      />
      {(!showToggleOnManualEntry || manualEntry) ? <button
        type="button"
        className="password-visibility-toggle"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? "Hide" : "Show"}
      </button> : null}
    </div>
  );
}
