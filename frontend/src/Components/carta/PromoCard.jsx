import { memo } from 'react'
import { formatoCorto } from '../../utils/fechas'

function PromoCard({ promo, resto }) {
  return (
    <article className={`promo ${promo.activa ? '' : 'promo--off'}`}>
      <span className="promo__tag">{promo.etiqueta}</span>
      <div>
        <strong>{promo.titulo}</strong>
        {resto && <span className="promo__resto">{resto}</span>}
        <p className="muted">{promo.descripcion}</p>
        <small className="muted">{promo.dias} · hasta {formatoCorto(promo.hasta)}</small>
      </div>
    </article>
  )
}
export default memo(PromoCard)
