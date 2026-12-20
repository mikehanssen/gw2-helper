/** A 24px item icon, or an empty tile when the item has none (e.g. it could not be looked up). */
export function ItemIcon({ icon }: Readonly<{ icon: string | null }>) {
  return icon ? (
    <img src={icon} alt="" width={24} height={24} loading="lazy" className="currency-icon" />
  ) : (
    <span className="currency-icon session-item-placeholder" aria-hidden="true" />
  )
}
