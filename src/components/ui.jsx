import { useEffect, useRef } from 'react';
import {
  ArrowUpRight, AudioLines, BookOpen, Bot, Brain, ChartNoAxesCombined, CodeXml, Coins, Cog, Compass, Dna, Globe2,
  Landmark, Leaf, PanelsTopLeft, PenTool, Rocket, Search, Sigma, Target, X, Zap,
} from 'lucide-react';
import { fields } from '../data/majors';

const icons = {audio:AudioLines,book:BookOpen,bot:Bot,brain:Brain,chart:ChartNoAxesCombined,code:CodeXml,coins:Coins,cog:Cog,dna:Dna,globe:Globe2,landmark:Landmark,leaf:Leaf,panels:PanelsTopLeft,pen:PenTool,rocket:Rocket,sigma:Sigma,target:Target,zap:Zap};

export function Glyph({ name, color = 'violet' }) {
  const Icon = icons[name] ?? Compass;
  return <span className="glyph" data-color={color}><Icon size={21} strokeWidth={1.75} aria-hidden="true" /></span>;
}

export function MajorGlyph({ major }) {
  return <Glyph name={major.icon} color={fields[major.field].color} />;
}

export function ArrowDot() {
  return <span className="arrow-dot"><ArrowUpRight size={17} aria-hidden="true" /></span>;
}

export function spotlight(event) {
  const tile = event.target.closest('[data-spotlight]');
  if (!tile) return;
  const {left,top} = tile.getBoundingClientRect();
  tile.style.setProperty('--spot-x', (event.clientX - left) + 'px');
  tile.style.setProperty('--spot-y', (event.clientY - top) + 'px');
}

export function Reveal({ children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = ref.current;
    if (node.getBoundingClientRect().top < innerHeight) return;
    node.dataset.waiting = 'true';
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        delete node.dataset.waiting;
        observer.disconnect();
      }
    }, {rootMargin:'0px 0px -12px 0px'});
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={'reveal ' + className}>{children}</div>;
}

export function SearchBox({ value, onChange, placeholder, inputRef, shortcut = false }) {
  return <div className="search-box glass" data-spotlight>
    <Search size={20} aria-hidden="true"/>
    <input ref={inputRef} aria-label="Поиск по каталогу" type="search" placeholder={placeholder} value={value}
      onChange={event => onChange(event.target.value)} />
    {value ? <button type="button" className="search-clear icon-btn" aria-label="Очистить поиск"
      onClick={() => { onChange(''); inputRef.current?.focus(); }}><X size={18}/></button>
      : shortcut && <kbd>Ctrl K</kbd>}
  </div>;
}

export function EmptyState({onReset}) {
  return <div className="empty glass"><Search size={27}/><h3>Ничего не найдено</h3>
    <p>Попробуйте другое название или сбросьте фильтры.</p>
    <button className="button secondary" onClick={onReset}>Сбросить фильтры</button></div>;
}

export function Dialog({ children, onClose, onBack, dialogKey, compact }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = previous; };
  }, []);
  useEffect(() => {
    dialogRef.current.scrollTop = 0;
    dialogRef.current.querySelector('.modal-close')?.focus();
  }, [dialogKey]);
  return <dialog ref={dialogRef} className={'dialog glass ' + (compact ? 'compact' : '')} aria-labelledby="dialog-title"
    onCancel={event => {event.preventDefault(); onClose();}}
    onClick={event => {if (event.target === event.currentTarget) onClose();}}>
    <div className="dialog-inner" data-spotlight>
      <div className="dialog-bar">
        {onBack && <button className="back-link" onClick={onBack}>← Назад</button>}
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Закрыть окно"><X size={19}/></button>
      </div>
      {children}
    </div>
  </dialog>;
}

export function normalize(search) {
  return search.toLocaleLowerCase('ru').replaceAll('ё','е').trim();
}

export function matches(search, ...values) {
  const content = normalize(values.join(' '));
  return normalize(search).split(/\s+/).every(part => content.includes(part));
}

export const campusAsset = filename => import.meta.env.BASE_URL + 'assets/campuses/' + filename;
