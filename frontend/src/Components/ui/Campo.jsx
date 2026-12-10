import { cloneElement } from 'react'

// Etiqueta + control + mensaje de error debajo (el control se marca en rojo si hay error)
export default function Campo({ id, label, error, className, children }) {
  const control = cloneElement(children, {
    id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined,
    className: `${children.props.className || 'input'} ${error ? 'input--err' : ''}`,
  })
  return (
    <div className={className}>
      <label className="lbl" htmlFor={id}>{label}</label>
      {control}
      {error && <p className="hint" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}
