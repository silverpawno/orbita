import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, ChevronDown, CircleUserRound, Compass, Moon, Snowflake, Sun } from 'lucide-react';
import '@fontsource-variable/manrope';
import './styles/main.css';
import './styles/details.css';
import { Avatar, AuthPanel, ProfilePanel } from './components/account';
import { AtlasHero, Catalog, PageHero, TestCallout, pages } from './components/catalog';
import { CareerTest, initialTest } from './components/career-test';
import { AwardDetail, MajorDetail, UniversityDetail } from './components/details';
import { Dialog, SearchBox, spotlight } from './components/ui';
import { awards } from './data/awards';
import { majorById } from './data/majors';
import { readLocal,writeLocal } from './data/storage';
import { universityById } from './data/universities';

const themes = {
  dark:{label:'Тёмная',icon:Moon},
  light:{label:'Светлая',icon:Sun},
  winter:{label:'Новый год',icon:Snowflake},
  halloween:{label:'Хэллоуин',icon:Pumpkin},
};
function Pumpkin({size = 18}) { return <span aria-hidden="true" style={{fontSize:size,lineHeight:1}}>🎃</span>; }

function pageFromHash() {
  const name = location.hash.slice(1);
  return Object.hasOwn(pages,name) ? name : 'majors';
}

function Header({page,onNavigate,theme,onTheme,account,onAccount}) {
  const menu = useRef(null);
  const ThemeIcon = themes[theme].icon;
  useEffect(()=>{
    const outside = event => {if (!menu.current?.contains(event.target)) menu.current?.removeAttribute('open');};
    const escape = event => {
      if (event.key==='Escape' && menu.current?.open) {
        menu.current.removeAttribute('open');
        menu.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[]);
  return <header className="topbar">
    <div className="topbar-inner frame">
      <a className="wordmark" href="#majors" aria-label="Beyonders — главная" onClick={event=>onNavigate(event,'majors')}>Beyonders<span>.</span></a>
      <nav aria-label="Главная навигация">{Object.entries(pages).map(([id,{label}])=><a key={id} href={'#'+id}
        className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={event=>onNavigate(event,id)}>{label}</a>)}</nav>
      <div className="header-tools">
        <details className="theme-menu" ref={menu}>
          <summary className="icon-btn theme-trigger" aria-label="Выбрать тему" title="Темы оформления"><ThemeIcon size={18}/><ChevronDown size={12}/></summary>
          <div className="theme-options glass">
            {Object.entries(themes).map(([id,{label,icon:Icon}])=><button type="button" key={id} className={theme===id?'active':''} aria-pressed={theme===id}
              onClick={()=>{onTheme(id);menu.current.open=false;menu.current.querySelector('summary')?.focus();}}><Icon size={16}/> {label}</button>)}
          </div>
        </details>
        <button className="profile-trigger button secondary" onClick={onAccount}>
          {account ? <Avatar account={account}/> : <CircleUserRound size={17}/>}
          <span>{account ? 'Профиль' : 'Войти'}</span>
        </button>
      </div>
    </div>
  </header>;
}

function App() {
  const [page,setPage] = useState(pageFromHash);
  const [filters,setFilters] = useState({});
  const [test,setTest] = useState(initialTest);
  const [stack,setStack] = useState([]);
  const [theme,setTheme] = useState(()=>{const saved=readLocal('theme','dark');return Object.hasOwn(themes,saved)?saved:'dark';});
  const [session,setSession] = useState(()=>readLocal('session',null));
  const [accounts,setAccounts] = useState(()=>readLocal('accounts',[]));
  const searchRef = useRef(null);
  const catalogRef = useRef(null);
  const openingControl = useRef(null);
  const account = accounts.find(user=>user.id===session);
  const active = stack.at(-1);
  const defaults = {query:'',category:'all',sort:'default'};
  const current = filters[page] ?? defaults;

  useEffect(()=>{
    const onHash = () => {setPage(pageFromHash());setStack([]);window.scrollTo(0,0);};
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme==='light' ? '#f4f3fc' : '#101017';
    try {writeLocal('theme',theme);} catch { /* theme is available until refresh */ }
  },[theme]);
  useEffect(()=>{
    if (page==='test' || active) return;
    const onShortcut = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown',onShortcut);
    return ()=>window.removeEventListener('keydown',onShortcut);
  },[page,active]);

  function navigate(next) {
    if (next!==page) {
      history.pushState(null,'','#'+next);
      setPage(next);
    }
    setStack([]);
    window.scrollTo(0,0);
  }
  function onNavigate(event,next) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button!==0) return;
    event.preventDefault();
    navigate(next);
  }
  function updateFilter(patch) {setFilters(previous=>({...previous,[page]:{...current,...patch}}));}
  function open(kind,id) {
    if (!stack.length) openingControl.current = document.activeElement;
    setStack(previous=>{
      const past = previous.findIndex(item=>item.kind===kind && item.id===id);
      return past===-1 ? [...previous,{kind,id}] : previous.slice(0,past+1);
    });
  }
  function close() {
    setStack([]);
    requestAnimationFrame(()=>openingControl.current?.focus({preventScroll:true}));
  }
  function login(id) {
    writeLocal('session',id);
    setAccounts(readLocal('accounts',[]));
    setSession(id);
  }
  function updateProfile(patch) {
    const updated = readLocal('accounts',[]).map(user=>user.id===session ? {...user,...patch} : user);
    writeLocal('accounts',updated);
    setAccounts(updated);
  }
  function logout() {
    try {writeLocal('session',null);} catch { /* still clear the in-memory session */ }
    setSession(null);
    close();
  }

  return <div className="site" onPointerMove={spotlight}>
    <a className="skip-link" href="#main-content" onClick={event=>{
      event.preventDefault();
      document.getElementById('main-content')?.focus();
    }}>К содержанию</a>
    {['winter','halloween'].includes(theme) && <div className="season-particles" aria-hidden="true">{Array.from({length:18},(_,index)=><i key={index} style={{'--particle':index}}/>)}</div>}
    <Header page={page} onNavigate={onNavigate} theme={theme} onTheme={setTheme} account={account} onAccount={()=>open('account','self')}/>
    <main id="main-content" className="frame main-frame" tabIndex={-1}>
      {page==='majors' && <AtlasHero onExplore={()=>{catalogRef.current?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});searchRef.current?.focus({preventScroll:true});}} onTest={()=>navigate('test')}/>}
      {['universities','awards'].includes(page) && <PageHero page={page}/>}
      {page==='test' ? <CareerTest state={test} setState={setTest} onOpen={open}/> : <section className="catalog-section" ref={catalogRef} aria-labelledby="catalog-title">
        <SearchBox value={current.query} onChange={query=>updateFilter({query})} inputRef={searchRef} placeholder={pages[page].search} shortcut/>
        <div className="section-heading">
          <h2 id="catalog-title">{page==='majors' ? 'Каталог специальностей' : page==='universities' ? 'Каталог университетов' : 'Каталог соревнований'}</h2>
          <p>{page==='majors' ? 'Посмотрите, что изучают, кем работают и где можно поступить.' : page==='universities' ? 'Рейтинг и процент поступления представлены как демоданные.' : 'Выберите уровень и узнайте, где проверить условия отбора и точные сроки.'}</p>
        </div>
        <Catalog page={page} {...current} setCategory={category=>updateFilter({category})} setSort={sort=>updateFilter({sort})}
          reset={()=>updateFilter(defaults)} onOpen={open}/>
        {page==='majors' && <TestCallout onTest={()=>navigate('test')}/>}
      </section>}
    </main>
    <footer className="footer frame">
      <a className="wordmark" href="#majors" onClick={event=>onNavigate(event,'majors')}>Beyonders<span>.</span></a>
      <span>Интерактивный атлас образования · демоверсия</span>
      {page!=='test' && <a href="#test" onClick={event=>onNavigate(event,'test')}>Профориентация <ArrowUpRight size={15}/></a>}
      {page==='test' && <a href="#majors" onClick={event=>onNavigate(event,'majors')}>Смотреть каталог <Compass size={15}/></a>}
    </footer>
    {active && <Dialog compact={active.kind==='account'} dialogKey={active.kind+active.id+Boolean(account)}
      onBack={stack.length>1 ? ()=>setStack(previous=>previous.slice(0,-1)) : undefined} onClose={close}>
      {active.kind==='major' && <MajorDetail major={majorById[active.id]} onOpen={open}/>}
      {active.kind==='university' && <UniversityDetail university={universityById[active.id]} onOpen={open}/>}
      {active.kind==='award' && <AwardDetail award={awards.find(award=>award.id===active.id)} onOpen={open}/>}
      {active.kind==='account' && (account ? <ProfilePanel account={account} onUpdate={updateProfile} onLogout={logout}/> : <AuthPanel onLogin={login}/>)}
    </Dialog>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
