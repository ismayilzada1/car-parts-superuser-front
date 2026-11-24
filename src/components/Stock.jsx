// Filiallar üzrə mövcud say (qalıq çıxılır rezerv) — /catalog/parts/{id}/availability cavabından
export default function Stock({ rows }) {
  return (
    <ul className="stock">
      {rows.map((b) => {
        const has = b.available_quantity > 0;
        return (
          <li key={b.branch_id}>
            <span className="stock-br">{b.branch_name}</span>
            <span className={`stock-val ${has ? 'in' : 'out'}`}>
              <span className="s-dot" aria-hidden="true" />
              {has ? `${b.available_quantity} ədəd` : 'Stokda yoxdur'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
