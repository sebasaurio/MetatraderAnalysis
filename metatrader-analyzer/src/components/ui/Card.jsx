export default function Card({ title, children, right, id, className, onClick, active }) {
  return (
    <div
      className={`card ${className || ''} ${onClick ? 'clickable' : ''}`}
      id={id}
      onClick={onClick}
      data-active={active ? 'true' : 'false'}
    >
      {(title || right) && (
        <div className="card-header">
          {title && <h3 className="card-title">{title}</h3>}
          {right}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  )
}