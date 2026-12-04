export function DropdownOptionsEditor({ options, onChange }) {
  const update = (index, value) => {
    const next = options.map((option, optionIndex) => (optionIndex === index ? value : option));
    onChange(next);
  };

  return (
    <div className="options-editor">
      <span>Dropdown options</span>
      {options.map((option, index) => (
        <div className="option-row" key={index}>
          <input
            type="text"
            value={option}
            placeholder={`Option ${index + 1}`}
            onChange={(event) => update(index, event.target.value)}
          />
          <button type="button" className="btn btn-ghost" onClick={() => onChange(options.filter((_, optionIndex) => optionIndex !== index))}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost" onClick={() => onChange([...options, ''])}>
        Add option
      </button>
    </div>
  );
}
