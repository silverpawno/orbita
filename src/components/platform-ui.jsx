import { ArrowRight, ArrowUpRight, Inbox } from 'lucide-react';
import { m } from 'framer-motion';

export function Intro({ label, title, description, aside }) {
  return <header className="platform-intro">
    <div><div className="eyebrow">{label}</div><h1>{title}</h1><p>{description}</p></div>
    {aside}
  </header>;
}

export function Sections({label, tabs, value, onChange, group}) {
  return <div className="platform-tabs" role="group" aria-label={label}>
    {tabs.map(([id,text])=><button type="button" key={id} onClick={()=>onChange(id)} aria-pressed={id===value}>
      {id===value && <m.span className="tab-plate" layoutId={group}/>}<span>{text}</span>
    </button>)}
  </div>;
}

export function Empty({title, text, action, onAction}) {
  return <div className="platform-empty glass"><Inbox size={21} aria-hidden="true"/><strong>{title}</strong><p>{text}</p>
    {action && <button className="button secondary" onClick={onAction}>{action}<ArrowRight size={15}/></button>}
  </div>;
}

export function LinkRow({ title, note, icon:Icon, onClick }) {
  return <button className="platform-row" onClick={onClick}>
    {Icon && <span className="row-icon"><Icon size={17}/></span>}
    <span><strong>{title}</strong>{note && <small>{note}</small>}</span>
    <ArrowUpRight size={16} className="row-arrow" aria-hidden="true"/>
  </button>;
}

export function SelectField({label, value, onChange, options}) {
  return <label className="platform-field"><span>{label}</span><select aria-label={label} value={value} onChange={event=>onChange(event.target.value)}>
    {options.map(([id,title])=><option key={id} value={id}>{title}</option>)}
  </select></label>;
}
