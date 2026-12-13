import { useState, type FormEvent } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router';
import { destinationSearchPath } from '../../../config/navigation';

/**
 * Hero destinations search. Sends the query to the Destinos page (`?q=`),
 * which already filters by name, municipality, category and description.
 */
export function HeroSearch() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `${destinationSearchPath}?q=${encodeURIComponent(q)}` : destinationSearchPath);
  }

  return (
    <form className="hero-search" role="search" aria-label="Buscar destinos" onSubmit={handleSubmit}>
      <label className="visually-hidden" htmlFor="hero-search-input">
        Buscar destinos, municipios o lugares turísticos
      </label>
      <div className="hero-search__field">
        <Search className="hero-search__icon" size={22} strokeWidth={2} aria-hidden="true" />
        <input
          id="hero-search-input"
          className="hero-search__input"
          type="search"
          name="q"
          placeholder="Busca destinos, municipios o lugares turísticos..."
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit" className="hero-search__submit">
          <span>Buscar</span>
          <ArrowRight className="hero-search__submit-arrow" size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
