import { FiSearch } from 'react-icons/fi'
import { Input, Select } from '../common/Input'
import './SearchFilterBar.css'

export default function SearchFilterBar({ search, onSearchChange, category, onCategoryChange, categories, placeholder }) {
  return (
    <div className="search-filter-bar">
      <div className="search-filter-search">
        <Input
          icon={<FiSearch />}
          placeholder={placeholder || 'Search…'}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      {categories && (
        <Select value={category} onChange={(e) => onCategoryChange(e.target.value)} className="search-filter-select">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      )}
    </div>
  )
}
