// Filiallar üzrə mövcud say (qalıq çıxılır rezerv) — /catalog/parts/{id}/availability cavabından
export default function Stock({ rows }) {
  return <ul className="stock">{rows.map((b) => <li key={b.branch_id}><span>{b.branch_name}</span><b className={b.available_quantity > 0 ? 'in' : 'out'}>{b.available_quantity > 0 ? `${b.available_quantity} ədəd` : 'Stokda yoxdur'}</b></li>)}</ul>;
}
