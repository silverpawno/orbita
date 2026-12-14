import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, ChevronDown, CircleUserRound, Compass, Layers3, Moon, Search, Sun, Orbit } from 'lucide-react';

import './styles/main.css';
import './styles/details.css';
import './styles/platform.css';
import './styles/release.css';
import { LazyMotion, MotionConfig, domMax, m } from 'framer-motion';
import { Avatar, AuthPanel, ProfilePanel } from './components/account';
import { AtlasHero, Catalog, PageHero, TestCallout, pages } from './components/catalog';
import { CareerTest, initialTest } from './components/career-test';
import { AwardDetail, MajorDetail, UniversityDetail } from './components/details';
import { Dialog, SearchBox, spotlight } from './components/ui';
import { awards } from './data/awards';
import { majorById } from './data/majors';
import { readLocal,writeLocal } from './data/storage';
import { universityById } from './data/universities';
import { careers, personalList } from './data/platform';
import { labs } from './data/labs';
import { memberName, toggleValue, useWorkspace } from './data/workspace';
import { Dashboard, GlobalSearch, PlatformNav, platformNav } from './components/PlatformShell';

import './styles/orbit.css';
import './styles/studio.css';
const Contact=lazy(()=>import('./components/Desk').then(m=>({default:m.Contact})));
const Desk=lazy(()=>import('./components/Desk').then(m=>({default:m.Desk})));

const Journal=lazy(()=>import('./components/Journal'));
const loadOpportunities = () => import('./components/Opportunities');
const loadLabs = () => import('./components/ExperienceLab');
const loadCareers = () => import('./components/CareerExplorer');
const loadPortfolio = () => import('./components/Portfolio');
const loadProfile = () => import('./components/MemberProfile');
const lazyView = (load, name) => lazy(()=>load().then(module=>({default:module[name]})));
const Opportunities = lazyView(loadOpportunities,'Opportunities');
const OpportunityDetail = lazyView(loadOpportunities,'OpportunityDetail');
const Experiences = lazyView(loadLabs,'Experiences');
const LabDetail = lazyView(loadLabs,'LabDetail');
const RunDetail = lazyView(loadLabs,'RunDetail');
const CareerExplorer = lazyView(loadCareers,'CareerExplorer');
const CareerChooser = lazyView(loadCareers,'CareerChooser');
const CareerDetail = lazyView(loadCareers,'CareerDetail');
const CareerComparison = lazyView(loadCareers,'CareerComparison');
const Portfolio = lazyView(loadPortfolio,'Portfolio');
const PortfolioPreview = lazyView(loadPortfolio,'PortfolioPreview');
const ProfilePage = lazyView(loadProfile,'ProfilePage');

const sitePages = new Set(['profile','admin','contact',...Object.keys(pages),...platformNav.map(([id])=>id)]);
const catalogPages = ['majors','universities','colleges','awards'];
const findCareer = id => careers.find(career=>career.id===id);
const findLab = id => labs.find(lab=>lab.id===id);

function Loading({dialog = false}) {
  const Heading = dialog?'h2':'h1';
  return <div className="platform-loading glass" role="status" aria-busy="true">
    <Heading id={dialog?'dialog-title':undefined}>Загружается…</Heading><span/><span/>
  </div>;
}

const themes = {
  dark:{label:'Тёмная',icon:Moon,background:'#09090b'},
  light:{label:'Светлая',icon:Sun,background:'#f5f5f4'},
  slate:{label:'Сланец',icon:Layers3,background:'#0e131b'},
  space:{label:'Космос',icon:Orbit,background:'#030509'},
};

const subpages = {
  opportunities:['all','for-you','new','saved','plan'],
  lab:['cases','drafts','history'],
  portfolio:['profile','works','lab'],
};

function routeFromHash() {
  const [page,selected] = location.hash.slice(1).split('/');
  if (!sitePages.has(page)) return 'home';
  return subpages[page]?.includes(selected) ? page+'/'+selected : page;
}

function makeId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)),word=>word.toString(16)).join('-');
}

function Header({page,onNavigate,theme,onTheme,account,displayName,onAccount,onSearch}) {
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
      <a className="wordmark" href="#home" aria-label="Beyonders — главная" onClick={event=>onNavigate(event,'home')}><svg width="29" height="29" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M2 28 12 4h12a6 6 0 0 1 2 11 7 7 0 0 1-4 13H2zm8-5h11a2.6 2.6 0 0 0 0-5h-9zm4-10h8a2 2 0 0 0 0-4h-6z"/></svg>Beyonders</a>
      <PlatformNav page={page} onNavigate={onNavigate}/>
      <div className="header-tools">
        {account?.admin&&<a href="#admin" className="pill">Панель</a>}
        <button className="button secondary search-trigger" onClick={onSearch} aria-label="Открыть глобальный поиск"><Search size={17}/><span>Поиск</span><kbd>Ctrl K</kbd></button>
        <details className="theme-menu" ref={menu}>
          <summary className="icon-btn theme-trigger" aria-label="Выбрать тему" title="Темы оформления"><ThemeIcon size={18}/><ChevronDown size={12}/></summary>
          <div className="theme-options glass">
            {Object.entries(themes).map(([id,{label,icon:Icon}])=><button type="button" key={id} className={theme===id?'active':''} aria-pressed={theme===id}
              onClick={()=>{onTheme(id);menu.current.open=false;menu.current.querySelector('summary')?.focus();}}><Icon size={16}/> {label}</button>)}
          </div>
        </details>
        <button className="profile-trigger button secondary" onClick={onAccount} aria-current={page==='profile'?'page':undefined}>
          {account ? <Avatar account={account} label={displayName}/> : <CircleUserRound size={17}/>}
          <span>{account ? 'Профиль' : 'Войти'}</span>
        </button>
      </div>
    </div>
  </header>;
}

function App() {
  const [route,setRoute] = useState(routeFromHash);
  const [page,subpage] = route.split('/');
  const [filters,setFilters] = useState({});

  const [stack,setStack] = useState([]);
  const [theme,setTheme] = useState(()=>{
    const saved = readLocal('theme','dark');
    if (saved==='winter'||saved==='paper') return 'space';
    if (saved==='halloween') return 'slate';
    return Object.hasOwn(themes,saved)?saved:'dark';
  });
  const [session,setSession] = useState(()=>readLocal('session',null));
  const [accounts,setAccounts] = useState(()=>readLocal('accounts',[]));
  const searchRef = useRef(null);
  const catalogRef = useRef(null);
  const openingControl = useRef(null);
  const globalQuery = useRef('');
  const member=accounts.find(user=>user.id===session);
  const status=import.meta.env.DEV && import.meta.env.VITE_PREVIEW_ADMIN===member?.id ? 1 : member?.status;
  const account=member && {...member,status,admin:status===1};
  useEffect(()=>{
    const refresh=()=>setAccounts(readLocal('accounts',[]));
    window.addEventListener('storage',refresh);
    return ()=>window.removeEventListener('storage',refresh);
  },[]);
  const [workspace,commitWorkspace] = useWorkspace(account);
  const [storageWarning,setStorageWarning] = useState('');
  const active = stack.at(-1);
  const catalogPage = page==='home' && !account ? 'majors' : page;
  const defaults = {query:'',category:'all',sort:'default'};
  const current = filters[catalogPage] ?? defaults;

  useEffect(()=>{
    const onHash = () => {setRoute(routeFromHash());setStack([]);window.scrollTo(0,0);};
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = themes[theme].background;
    try {writeLocal('theme',theme);} catch { /* theme is available until refresh */ }
  },[theme]);
  useEffect(()=>{
    if (active) return;
    const onShortcut = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k') {
        event.preventDefault();
        open('global-search','search');
      }
    };
    window.addEventListener('keydown',onShortcut);
    return ()=>window.removeEventListener('keydown',onShortcut);
  },[active]);

  function navigate(next,selected) {
    const target = selected ? next+'/'+selected : next;
    if (target!==route) {
      history.pushState(null,'','#'+target);
      setRoute(target);
    }
    setStack([]);
    window.scrollTo(0,0);
  }
  function onNavigate(event,next) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button!==0) return;
    event.preventDefault();
    navigate(next);
  }
  function updateFilter(patch) {setFilters(previous=>({...previous,[catalogPage]:{...current,...patch}}));}
  function commit(change) {
    try {
      commitWorkspace(change);
      setStorageWarning('');
      return true;
    } catch {
      setStorageWarning('Браузер не сохранил последнее изменение. Оно доступно до перезагрузки.');
      return false;
    }
  }
  function updateWorkspaceProfile(patch) {
    return commit(previous=>({...previous,profile:{...previous.profile,...patch}}));
  }
  function toggleProfile(key,value) {
    commit(previous=>({...previous,profile:{...previous.profile,[key]:toggleValue(previous.profile[key],value)}}));
  }
  function toggleSaved(id) {
    commit(previous=>({...previous,saved:toggleValue(previous.saved,id)}));
  }
  function updateApplication(id,stage) {
    commit(previous=>{
      const applications = {...previous.applications};
      if (stage) applications[id] = stage;
      else delete applications[id];
      return {...previous,applications};
    });
  }
  function toggleCompare(id) {
    commit(previous=>previous.compare.length>=3 && !previous.compare.includes(id)
      ? previous : {...previous,compare:toggleValue(previous.compare,id)});
  }
  function saveDraft(id,draft) {
    commit(previous=>({...previous,drafts:{...previous.drafts,[id]:{...draft,updatedAt:new Date().toISOString()}}}));
  }
  function completeLab(labId,answers) {
    const run = {id:makeId(),labId,answers,state:"На проверке",completedAt:new Date().toISOString()};
    commit(previous=>{
      const drafts = {...previous.drafts};
      delete drafts[labId];
      return {...previous,drafts,runs:[run,...previous.runs]};
    });
    return run;
  }
  function saveWork(work) {
    const updated = {...work,id:work.id ?? makeId()};
    commit(previous=>{
      const works = previous.profile.works.some(item=>item.id===updated.id)
        ? previous.profile.works.map(item=>item.id===updated.id?{...item,...updated}:item) : [updated,...previous.profile.works];
      return {...previous,profile:{...previous.profile,works}};
    });
  }
  function deleteWork(id) {
    commit(previous=>({...previous,profile:{...previous.profile,works:previous.profile.works.filter(item=>item.id!==id)}}));
  }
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
    setStorageWarning('');
    navigate('profile');
  }
  function updateProfile(patch) {
    const updated = readLocal('accounts',[]).map(user=>user.id===session ? {...user,...patch} : user);
    writeLocal('accounts',updated);
    setAccounts(updated);
  }
  function logout() {
    try {writeLocal('session',null);} catch { /* still clear the in-memory session */ }
    setSession(null);
    setStorageWarning('');
    close();
  }

  function showCatalog() {
    const catalog = catalogRef.current;
    if (!catalog) return;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    catalog.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    catalog.querySelector('h2')?.focus({ preventScroll:true });
  }

  const search = catalogPages.includes(catalogPage) && <SearchBox
    value={current.query} onChange={query=>updateFilter({query})} inputRef={searchRef}
    placeholder={pages[catalogPage].search}
  />;
  const catalog = catalogPages.includes(catalogPage) && <>
    {catalogPage==='majors' ? <AtlasHero onExplore={showCatalog} onTest={()=>navigate('test')} search={search}
      onOpportunities={page==='home'?()=>navigate('opportunities'):undefined}/> : <PageHero page={catalogPage}/>}

    <section className="catalog-section" ref={catalogRef} aria-labelledby="catalog-title">
      {catalogPage!=='majors' && search}
      <div className="section-heading">
        <h2 id="catalog-title" tabIndex={-1}>{catalogPage==='majors'?'Каталог специальностей':catalogPage==='universities'?'Каталог университетов':catalogPage==='colleges'?'Каталог колледжей':'Каталог соревнований'}</h2>
        <p>{catalogPage==='majors'?'Посмотрите, что изучают, кем работают и где можно поступить.':catalogPage==='universities'||catalogPage==='colleges'?'Направления указаны для ориентира. Сверяйте их с актуальными программами.':'Выберите уровень и узнайте, где проверить условия отбора и точные сроки.'}</p>
      </div>
      <Catalog page={catalogPage} {...current} setCategory={category=>updateFilter({category})} setSort={sort=>updateFilter({sort})}
        reset={()=>updateFilter(defaults)} onOpen={open}/>
      {catalogPage==='majors' && <TestCallout onTest={()=>navigate('test')}/>}
    </section>
  </>;
  const activeLab = active?.kind==='lab' ? findLab(active.id) : null;
  const activeOpportunity = active?.kind==='opportunity' ? personalList(workspace).find(item=>item.id===active.id) : null;
  const activeCareer = active?.kind==='career' ? findCareer(active.id) : null;
  const activeRun = active?.kind==='lab-run' ? workspace.runs.find(run=>run.id===active.id) : null;

  return <div className="site" onPointerMove={spotlight}>
    <a className="skip-link" href="#main-content" onClick={event=>{
      event.preventDefault();
      document.getElementById('main-content')?.focus();
    }}>К содержанию</a>
    <Header page={page} onNavigate={onNavigate} theme={theme} onTheme={setTheme} account={account} displayName={memberName(account,workspace.profile)}
      onAccount={()=>account?navigate('profile'):open('account','self')} onSearch={()=>open('global-search','search')}/>
    <main data-section={page} id="main-content" className="frame main-frame" tabIndex={-1}>
        <m.div key={route+(page==='home'&&account?'-signed':'')} initial={{opacity:.65,y:4}} animate={{opacity:1,y:0}} transition={{duration:.14}}>
          <Suspense fallback={<Loading/>}>
            {page==='home' && <Dashboard account={account} workspace={workspace} onNavigate={navigate} onOpen={open} guestLanding={catalog}/>}
            {catalogPages.includes(page) && catalog}
            {page==='admin' && <Desk account={account}/>}
            {page==='contact' && <Contact workspace={workspace} commit={commit}/>}
            {page==='discussion' && <Journal key={account?.id} account={account}/>}
            {page==='test' && <CareerTest state={workspace.assessment??initialTest} setState={assessment=>commit(w=>({...w,assessment}))} onOpen={open}/>}
            {page==='opportunities' && <Opportunities initialTab={subpage} workspace={workspace} onSave={toggleSaved} onOpen={open}
              onPortfolio={()=>navigate('portfolio','profile')} onArchive={()=>navigate('awards')}/>}
            {page==='lab' && <Experiences initialTab={subpage} workspace={workspace} onOpen={open}/>}
            {page==='careers' && <CareerExplorer workspace={workspace} onCompare={toggleCompare} onOpen={open}
              onMajors={()=>navigate('majors')} onTest={()=>navigate('test')}/>}
            {page==='profile' && <ProfilePage account={account} workspace={workspace} onSave={updateWorkspaceProfile}
              onSettings={()=>open('account','self')} onAuth={()=>open('account','self')} onNavigate={navigate}/>}
            {page==='portfolio' && <Portfolio key={account?.id ?? 'guest'} initialTab={subpage} account={account} workspace={workspace} onProfile={updateWorkspaceProfile}
              onInterest={key=>toggleProfile('interests',key)} onSkill={key=>toggleProfile('skills',key)} onWork={saveWork}
              onDelete={deleteWork} onOpen={open} onAuth={()=>account?navigate('profile'):open('account','self')}/>}
          </Suspense>
        </m.div>
    </main>
    <footer className="footer frame">
      <a className="wordmark" href="#home" onClick={event=>onNavigate(event,'home')}><svg width="29" height="29" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M2 28 12 4h12a6 6 0 0 1 2 11 7 7 0 0 1-4 13H2zm8-5h11a2.6 2.6 0 0 0 0-5h-9zm4-10h8a2 2 0 0 0 0-4h-6z"/></svg>Beyonders</a>
      <a href="#contact">Связь с администрацией ↗</a>
      {page!=='test' && <a href="#test" onClick={event=>onNavigate(event,'test')}>Профориентация <ArrowUpRight size={15}/></a>}
      {page==='test' && <a href="#majors" onClick={event=>onNavigate(event,'majors')}>Смотреть каталог <Compass size={15}/></a>}
    </footer>
    {storageWarning && <div className="storage-warning glass" role="status">{storageWarning}<button className="text-link" onClick={()=>setStorageWarning('')}>Закрыть</button></div>}
    {active && <Dialog focusInitial={active.kind==='global-search'?'input':undefined} compact={active.kind==='account'} dialogKey={active.kind+active.id+Boolean(account)}
      onBack={stack.length>1 ? ()=>setStack(previous=>previous.slice(0,-1)) : undefined} onClose={close}>
      <Suspense fallback={<Loading dialog/>}>
      {active.kind==='global-search' && <GlobalSearch key="global-search" rememberedQuery={globalQuery} onOpen={open} onNavigate={navigate}/>}
      {activeOpportunity && <OpportunityDetail onTarget={date=>commit(w=>({...w,targets:{...w.targets,[activeOpportunity.id]:date}}))} item={activeOpportunity} saved={workspace.saved.includes(activeOpportunity.id)} onSave={()=>toggleSaved(activeOpportunity.id)} application={workspace.applications[activeOpportunity.id] ?? ''}
        onApplication={stage=>updateApplication(activeOpportunity.id,stage)} onOpen={open}/>}
      {activeLab && <LabDetail key={activeLab.id} lab={activeLab} draft={workspace.drafts[activeLab.id]} onDraft={saveDraft} onFinish={completeLab}
        onReview={workspace.runs.some(run=>run.labId===activeLab.id)?()=>open('lab-run',workspace.runs.find(run=>run.labId===activeLab.id).id):undefined}/>}
      {activeRun && <RunDetail lab={findLab(activeRun.labId)} run={activeRun} revise={()=>{if(workspace.drafts[activeRun.labId]&&!confirm("Заменить текущий черновик этой практики?"))return;saveDraft(activeRun.labId,{step:0,answers:activeRun.answers});open('lab',activeRun.labId)}}/>}
      {activeCareer && <CareerDetail key={activeCareer.id} career={activeCareer} profile={workspace.profile}
        toggleSkill={key=>toggleProfile('skills',key)} onOpen={open}/>}
      {active.kind==='comparison' && <CareerComparison items={workspace.compare.map(findCareer).filter(Boolean)} onOpen={open}/>}
      {active.kind==='career-field' && <CareerChooser title="Профессии направления" items={careers.filter(career=>career.field===active.id)} onOpen={open}/>}
      {active.kind==='career-major' && <CareerChooser title="Связанные профессии" items={careers.filter(career=>career.majors.includes(active.id))} onOpen={open}/>}
      {active.kind==='portfolio-preview' && <PortfolioPreview account={account} workspace={workspace} onOpen={open}/>}
      {active.kind==='major' && <MajorDetail key={active.id} major={majorById[active.id]} onOpen={open}/>}
      {active.kind==='university' && <UniversityDetail university={universityById[active.id]} onOpen={open}/>}
      {active.kind==='award' && <AwardDetail award={awards.find(award=>award.id===active.id)} onOpen={open}/>}
      {active.kind==='account' && (account ? <ProfilePanel account={account} profile={workspace.profile} onUpdate={updateProfile} onLogout={logout}/> : <AuthPanel onLogin={login}/>)}
      </Suspense>
    </Dialog>}
  </div>;
}

createRoot(document.getElementById('root')).render(
  <LazyMotion features={domMax}><MotionConfig reducedMotion="user"><App/></MotionConfig></LazyMotion>
);
