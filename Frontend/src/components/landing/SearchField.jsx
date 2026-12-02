/**
 * @module src/components/landing/SearchField
 * @responsibility Campo de búsqueda accesible con envío y borrado.
 */
import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchField({ initialValue = '', onSearch, placeholder = 'Buscar agentes, reportes o integraciones…' }) {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  const submit = (event) => {
    event.preventDefault();
    onSearch(value);
  };

  return (
    <form className="search-field" onSubmit={submit} role="search">
      <label htmlFor="landing-search" className="sr-only">Buscar en el catálogo</label>
      <div className="search-field__control">
        <Search size={18} aria-hidden="true" />
        <input
          id="landing-search"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            className="search-field__clear"
            aria-label="Borrar búsqueda"
            onClick={() => { setValue(''); onSearch(''); }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <button type="submit" className="btn btn--primary">Buscar</button>
    </form>
  );
}
