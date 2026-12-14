import {awards} from './awards';
export const skills = {
  research:'Исследование', analytics:'Анализ данных', strategy:'Стратегия', writing:'Деловое письмо',
  editing:'Редактура', finance:'Финансовое моделирование', negotiation:'Переговоры', law:'Правовой анализ',
  product:'Продуктовое мышление', ux:'UX-исследование', prototyping:'Прототипирование', engineering:'Разработка',
  planning:'Планирование', experiment:'Эксперименты', presenting:'Презентация', management:'Управление командой',
};

export const fields = {
  business:'Бизнес', marketing:'Маркетинг', relations:'Международные отношения', finance:'Финансы',
  law:'Право', media:'Медиа', it:'IT', design:'Дизайн', management:'Менеджмент',
};

export const formats = {online:'Онлайн', varies:'По программе', onsite:'Очно', hybrid:'Гибрид'};
export const opportunityTypes = {
  olympiad:'Олимпиада', internship:'Стажировка', hackathon:'Хакатон', case:'Кейс-чемпионат',
  contest:'Международный конкурс', research:'Исследовательская программа', education:'Образовательная программа',
};

// Reference directory. Dates are personal targets, never inferred admissions deadlines.
const topics={
 imo:'it',ioi:'it',ipho:'it',isef:'it design',breakthrough:'media marketing',ieo:'finance business',
 igem:'management media',icpc:'it',james:'design it',hult:'business management marketing',moot:'law relations'
};
const directory=[
 ['hu-study','Stipendium Hungaricum','education','onsite','business relations it','research writing','Подбор программ в Венгрии. Сверьте доступные для своей страны направления и порядок подачи.','https://stipendiumhungaricum.hu/','Проверьте требования направляющей стороны'],
 ['de-study','DAAD · Scholarships & Funding','education','varies','it design business','research writing','Навигатор по финансированию учёбы и исследований в Германии.','https://www.daad.de/en/studying-in-germany/scholarships/','Уточните допустимый уровень обучения'],
 ['tr-study','Türkiye Scholarships','education','onsite','management relations media','writing presenting','Изучите программы обучения в Турции и условия конкурсного отбора.','https://www.turkiyeburslari.gov.tr/','Сравните языки обучения и доступные направления'],
 ['ca-study','EduCanada · International scholarships','education','varies','finance business law','analytics writing','Каталог международных стипендий и обменов в Канаде.','https://www.educanada.ca/scholarships-bourses/index.aspx?lang=eng','Проверьте страну и порядок номинации'],
 ['forage','Forage','education','online','business design it marketing law finance','analytics strategy writing','Виртуальные пробы профессий с заданиями от компаний. Выберите роль и сравните свой подход с примером.','https://www.theforage.com/','Подберите программу по роли и языку'],
 ['unicef','UNICEF Careers','internship','varies','relations media management law','research writing planning','Стажировки в разных подразделениях ЮНИСЕФ. Изучите список вакансий и требования к образованию и языкам.','https://www.unicef.org/careers/internships','Проверьте условия конкретной вакансии'],
 ['gsoc','Google Summer of Code','education','online','it','engineering planning','Проект с наставником в сообществе открытого исходного кода. Начните с изучения организаций и задач.','https://summerofcode.withgoogle.com/','Изучите правила текущего цикла и требования к участникам'],
 ['cfa','CFA Institute Research Challenge','case','varies','finance business','analytics finance presenting','Командный анализ компании и защита инвестиционного исследования. Узнайте о локальном этапе через университет.','https://www.cfainstitute.org/insights/events/research-challenge','Проверьте участие своего вуза'],
 ['kaggle','Kaggle Competitions','contest','online','it finance','analytics experiment','Задачи с наборами данных и открытыми критериями оценки. Сравните форматы исследовательских и учебных соревнований.','https://www.kaggle.com/competitions','Проверьте правила команды и использования данных'],
 ['mlh','Major League Hacking','hackathon','varies','it design management','engineering prototyping presenting','Календарь студенческих хакатонов. Выберите конкретную площадку, посмотрите тему и условия участия.','https://mlh.io/','Уточните уровень подготовки и формат участия']
].map(([id,title,type,format,areas,skills,summary,url,level])=>({id,title,type,format,areas:areas.split(' '),skills:skills.split(' '),summary,url,level}));
export const opportunities=[...directory,...awards.map(a=>({
 id:'award-'+a.id,title:a.name,type:a.id==='isef'?'research':a.id==='hult'?'case':a.kind==='Олимпиада'?'olympiad':'contest',
 format:'varies',areas:topics[a.id].split(' '),skills:a.id==='ioi'||a.id==='icpc'?['engineering','analytics']:['research','presenting'],
 level:a.level,summary:a.description,url:a.site,window:a.window
}))].map(item=>({...item,country:({'hu-study':'Венгрия','de-study':'Германия','tr-study':'Турция','ca-study':'Канада'})[item.id]||'Международная',published:'2026-12-14',deadline:'',
 requirements:[item.level,item.window||'Проверьте актуальный набор и даты на официальной странице','Сверьте страну участия, возраст, язык и правила подачи.'],
 resource:'Перейти к организатору'}));
export function personalList(workspace){
 return opportunities.map(item=>({...item,deadline:workspace.targets?.[item.id]||''}));
}

export const careers = [
  ['business-analyst','Бизнес-аналитик','business','Сравнивает рынки, процессы и экономику решений, чтобы бизнес мог выбрать следующий шаг.',
    ['research','analytics','strategy','presenting'],['ib','econ','ds'],
    ['Собрать данные о рынке и проверить допущения','Построить модель сценариев','Защитить рекомендацию перед командой'],
    ['09:30 · проверка входных данных','12:00 · встреча с коммерческой командой','15:00 · сравнение сценариев и записка руководителю'],
    ['Младший аналитик','Бизнес-аналитик','Руководитель аналитики']],
  ['marketer','Маркетолог','marketing','Выбирает аудиторию и каналы продвижения, планирует эксперименты и оценивает их окупаемость.',
    ['research','experiment','analytics','writing'],['mkt','com','ib'],
    ['Сегментировать аудиторию','Тестировать креативы и каналы','Следить за стоимостью привлечения и конверсией'],
    ['10:00 · сводка кампании','12:30 · обсуждение креативов','16:00 · запуск теста двух предложений'],
    ['Младший маркетолог','Маркетолог продукта','Руководитель маркетинга']],
  ['policy','Аналитик международной политики','relations','Изучает интересы сторон, сопоставляет источники и готовит рекомендации для переговоров.',
    ['research','negotiation','writing','presenting'],['ir','econ','com'],
    ['Проверять источники и заявления','Описывать сценарии переговоров','Готовить записки для делегации'],
    ['09:00 · мониторинг изменений','11:30 · сверка позиций сторон','15:00 · бриф для делегации'],
    ['Младший исследователь','Политический аналитик','Советник по внешним связям']],
  ['finance-analyst','Финансовый аналитик','finance','Превращает отчётность в прогноз и помогает оценить риски бюджета или инвестиций.',
    ['finance','analytics','research','presenting'],['econ','ds','math'],
    ['Проверять отчётность и сверять показатели','Обновлять модель движения денег','Показывать чувствительность прогноза к рискам'],
    ['09:30 · сверка факта с бюджетом','13:00 · обновление прогноза','16:00 · обсуждение рисков'],
    ['Младший аналитик','Финансовый аналитик','Руководитель финансового планирования']],
  ['legal','Юрист по коммерческим договорам','law','Проверяет обязательства сторон, формулирует условия договора и объясняет практические риски.',
    ['law','writing','negotiation','research'],['ir','ib','econ'],
    ['Сопоставлять договор с требованиями','Предлагать правки и варианты защиты','Проверять сроки, доказательства и полномочия'],
    ['09:00 · проверка версии договора','12:00 · звонок с коммерческой командой','15:30 · отправка редакции контрагенту'],
    ['Помощник юриста','Юрист по договорам','Ведущий коммерческий юрист']],
  ['producer','Медиапродюсер','media','Собирает историю, команду и производство материала от редакционного задания до выпуска.',
    ['editing','writing','planning','research'],['com','mkt','ux'],
    ['Проверять источники и согласия','Задавать структуру истории','Координировать монтаж, публикацию и метрики'],
    ['10:00 · редакционная планёрка','13:00 · интервью и проверка фактов','17:00 · утверждение первой версии'],
    ['Ассистент продюсера','Медиапродюсер','Исполнительный продюсер']],
  ['software','Инженер программных продуктов','it','Проектирует, выпускает и сопровождает сервисы, учитывая надёжность и ограничения продукта.',
    ['engineering','analytics','product','planning'],['cs','ds','rob'],
    ['Формулировать требования к функции','Писать, проверять и сопровождать код','Наблюдать за качеством релизов'],
    ['09:45 · сверка ошибок сервиса','11:00 · реализация и ревью','15:00 · проверка на тестовой среде'],
    ['Младший инженер','Инженер продукта','Технический лидер']],
  ['designer','Продуктовый дизайнер','design','Исследует проблемы пользователей и проектирует понятные взаимодействия в цифровых продуктах.',
    ['ux','prototyping','product','presenting'],['ux','arch','com'],
    ['Проводить интервью и тесты','Собирать сценарии взаимодействия','Осмыслять обратную связь вместе с продуктом и разработкой'],
    ['10:00 · просмотр интервью','12:00 · прототипирование','16:00 · проверка сценария с пользователем'],
    ['Младший дизайнер','Продуктовый дизайнер','Дизайн-лид']],
  ['operations','Операционный менеджер','management','Устраняет узкие места, расставляет приоритеты и отвечает за устойчивую работу процессов.',
    ['planning','management','strategy','analytics'],['ib','econ','me'],
    ['Описывать поток задач и ограничения','Распределять ответственность','Управлять сроками и рисками процесса'],
    ['09:00 · обзор загрузки команды','11:00 · планирование смен','16:00 · проверка показателей'],
    ['Координатор операций','Операционный менеджер','Руководитель операций']],
].map(([id,title,field,summary,competencies,majors,duties,day,path])=>({
  id,title,field,summary,skills:competencies,majors,duties,day,path,
}));

export function dateLabel(date) {
  if(!date)return 'Срок не задан';
  return new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date));
}

function calendarDate(value) {
  const date = new Date(value);
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate());
}

export function opportunityStatus(item, now = new Date()) {
  const today = calendarDate(now);
  const days = Math.round((Date.parse(item.deadline) - today) / 86400000);
  const sincePublished = Math.round((today - Date.parse(item.published)) / 86400000);
  return {days, fresh:sincePublished >= 0 && sincePublished <= 7, closing:days >= 0 && days <= 14, closed:days < 0};
}

export function rankMatches(items, profile, missing = []) {
  return items.map(item => {
    const areas = item.areas ?? [item.field];
    const interest = areas.filter(area=>profile.interests.includes(area)).length;
    const skill = item.skills.filter(value=>(missing.length ? missing : profile.skills).includes(value)).length;
    return {item, score: interest * 3 + skill * 2};
  }).sort((a,b)=>b.score-a.score).filter(match=>match.score > 0).map(match=>match.item);
}

export function eligible(item, age) {
  if(!age)return true;
  if(item.id==='unicef'||item.id==='gsoc')return Number(age)>=18;
  if(item.level?.startsWith('Студенты'))return Number(age)>=16;
  if(item.level==='Школьники'||item.level==='Подростки')return Number(age)<20;
  return true;
}
