/**
 * Shared editorial chapter card shell.
 */
export default function Chapter({
  id,
  kicker,
  title,
  body,
  wide = false,
  className = '',
  children,
}) {
  return (
    <div
      className={`chapter-inner ${wide ? 'chapter-inner--wide' : ''} ${className}`.trim()}
    >
      {kicker && <p className="chapter-kicker">{kicker}</p>}
      {title && (
        <h2 id={id ? `heading-${id}` : undefined} className="chapter-title">
          {title}
        </h2>
      )}
      {body && <p className="chapter-body">{body}</p>}
      {children}
    </div>
  );
}
