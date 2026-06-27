import './Input.css'

export function FormField({ label, error, children, hint, required }) {
  return (
    <div className="form-field">
      {label && (
        <label className="form-label">
          {label} {required && <span className="form-required">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <span className="form-hint">{hint}</span>}
      {error && <span className="form-error">{error}</span>}
    </div>
  )
}

export function Input({ icon, error, className = '', ...rest }) {
  return (
    <div className={`input-wrapper ${error ? 'input-error' : ''}`}>
      {icon && <span className="input-icon">{icon}</span>}
      <input className={`input-field ${icon ? 'has-icon' : ''} ${className}`} {...rest} />
    </div>
  )
}

export function Select({ children, error, className = '', ...rest }) {
  return (
    <select className={`input-field select-field ${error ? 'input-error' : ''} ${className}`} {...rest}>
      {children}
    </select>
  )
}

export function Textarea({ error, className = '', ...rest }) {
  return (
    <textarea className={`input-field textarea-field ${error ? 'input-error' : ''} ${className}`} {...rest} />
  )
}
