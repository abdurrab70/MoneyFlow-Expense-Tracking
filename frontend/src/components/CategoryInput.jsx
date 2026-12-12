import { useMemo, useState } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';

export default function CategoryInput({ value, onChange, options, placeholder = 'Choose or type a category' }) {
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => {
    const query = value.trim().toLowerCase();
    return options.filter((item) => !query || item.toLowerCase().includes(query));
  }, [options, value]);
  return <div className="category-combo">
    <div className="category-input-wrap">
      <button type="button" className="category-chevron category-clear-button" onClick={() => { if (value) { onChange(''); setOpen(true); } else setOpen((state) => !state); }} aria-label={value ? "Clear category" : "Show categories"} title={value ? "Clear category" : "Show categories"}>{value ? <X size={15}/> : <ChevronDown size={16}/>}</button>
      <input required maxLength="50" value={value} onChange={(event) => { onChange(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); if (event.key === 'Enter' && open && filtered.length) { event.preventDefault(); onChange(filtered[0]); setOpen(false); } }} placeholder={placeholder} aria-expanded={open} />
    </div>
    {open && <>
      <button className="category-dismiss" type="button" aria-label="Close categories" onClick={() => setOpen(false)}/>
      <div className="category-options" role="listbox">
        {filtered.length ? filtered.map((item) => <button type="button" role="option" aria-selected={value === item} key={item} onClick={() => { onChange(item); setOpen(false); }}>{item}{value === item && <Check size={14}/>}</button>) : <span className="category-no-match">Use “{value}” as a custom category</span>}
        {value.trim() && !options.some((item) => item.toLowerCase() === value.trim().toLowerCase()) && <button type="button" className="category-custom" onClick={() => setOpen(false)}>Use “{value.trim()}”</button>}
      </div>
    </>}
  </div>;
}
