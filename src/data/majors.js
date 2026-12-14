import {moreSubjects} from './atlas.js';
export const fields = {
  tech: { label: 'Технологии', color: 'violet' },
  engineering: { label: 'Инженерия', color: 'blue' },
  business: { label: 'Бизнес', color: 'mint' },
  creative: { label: 'Креатив', color: 'rose' },
  science: { label: 'Наука', color: 'amber' },
  society: { label: 'Общество', color: 'cyan' },
};

const entries = [
  ['cs','Computer Science','Компьютерные науки','tech','code','Алгоритмы, вычислительные системы и разработка программного обеспечения.','systems discovery',['Software Engineer|35–160','Backend Engineer|35–150','Security Analyst|30–130','Systems Engineer|32–140']],
  ['ds','Data Science','Наука о данных','tech','chart','Статистика, машинное обучение и принятие решений на основе данных.','discovery systems',['Data Scientist|35–155','Data Analyst|24–105','ML Engineer|42–175','Analytics Engineer|35–145']],
  ['me','Mechanical Engineering','Машиностроение','engineering','cog','Проектирование машин, производственных систем и физических устройств.','systems discovery',['Mechanical Engineer|25–110','Design Engineer|26–115','Manufacturing Engineer|25–105','Mechatronics Engineer|30–125']],
  ['ee','Electrical Engineering','Электротехника','engineering','zap','Электроника, энергетика, датчики и управление электрическими системами.','systems discovery',['Electrical Engineer|28–120','Electronics Engineer|27–125','Power Systems Engineer|30–128','Embedded Engineer|33–140']],
  ['ib','International Business','Международный бизнес','business','globe','Международные рынки, операционная стратегия и развитие компаний.','enterprise people',['Business Development Manager|28–135','Market Analyst|25–105','Trade Specialist|23–95','Operations Manager|30–130']],
  ['ux','Interaction Design','Дизайн взаимодействия','creative','pen','Интерфейсы, прототипы и исследование того, как люди пользуются продуктами.','creative people',['Product Designer|28–145','UX Researcher|28–125','Interaction Designer|25–125','Design Technologist|33–145']],
  ['ae','Aerospace Engineering','Аэрокосмическая инженерия','engineering','rocket','Аэродинамика, двигатели, авиационные и космические аппараты.','systems discovery',['Aerospace Engineer|32–145','Propulsion Engineer|30–140','Flight Test Engineer|33–150','Systems Integration Engineer|34–145']],
  ['bio','Bioengineering','Биоинженерия','science','dna','Инженерные подходы к биологии, медицинским устройствам и биоматериалам.','discovery systems',['Biomedical Engineer|26–120','Medical Device Engineer|30–130','Biomaterials Researcher|24–110','Clinical Engineer|25–105']],
  ['mkt','Marketing','Маркетинг','business','target','Исследование аудитории, позиционирование и развитие брендов.','enterprise creative',['Brand Manager|28–125','Growth Marketer|26–130','Market Research Analyst|23–100','Digital Marketing Specialist|20–95']],
  ['com','Media & Communication','Медиа и коммуникации','creative','audio','Производство контента, коммуникационные стратегии и развитие аудитории.','creative people',['Communications Specialist|22–100','Content Producer|20–105','PR Manager|28–125','Media Strategist|26–115']],
  ['psy','Psychology','Психология','society','brain','Поведение, мышление и эмоции человека через исследования и практику.','people discovery',['Behavioral Researcher|23–105','Organizational Psychologist|30–125','UX Researcher|28–125','Clinical Psychologist|28–135']],
  ['env','Environmental Science','Науки об окружающей среде','science','leaf','Климат, экосистемы и количественная оценка воздействия на природу.','discovery people',['Environmental Consultant|23–105','Climate Analyst|27–115','Conservation Scientist|21–95','Sustainability Analyst|25–115']],
  ['econ','Economics','Экономика','business','coins','Рынки, стимулы и экономическая политика на основе моделей и данных.','enterprise discovery',['Economist|30–140','Economic Policy Analyst|24–115','Financial Analyst|27–130','Economic Consultant|30–145']],
  ['ir','International Relations','Международные отношения','society','landmark','Дипломатия, международные институты и взаимодействие государств.','people enterprise',['Policy Analyst|23–105','International Program Officer|24–105','Political Risk Analyst|30–130','Diplomatic Officer|24–110']],
  ['arch','Architecture','Архитектура','creative','panels','Пространства, здания и городская среда от концепции до проекта.','creative systems',['Architect|25–115','Architectural Designer|23–100','Urban Designer|26–115','BIM Specialist|25–110']],
  ['rob','Robotics','Робототехника','engineering','bot','Датчики, управление и программирование автономных устройств.','systems creative',['Robotics Engineer|32–145','Controls Engineer|28–125','Automation Engineer|28–120','Computer Vision Engineer|40–165']],
  ['math','Applied Mathematics','Прикладная математика','science','sigma','Математическое моделирование, оптимизация и численные методы.','discovery systems',['Applied Mathematician|29–140','Quantitative Analyst|40–180','Operations Research Analyst|28–120','Simulation Engineer|30–130']],
  ['edu','Education Studies','Исследования в образовании','society','book','Как люди учатся и как лучше проектировать образовательные программы.','people creative',['Instructional Designer|23–105','Education Researcher|23–100','Learning Experience Designer|26–115','Education Program Manager|25–110']],
];

export const majors = entries.concat(moreSubjects).map(([id,name,ru,field,icon,description,traits,roles]) => ({
  id,name,ru,field,icon,description,traits:traits.split(' '),
  roles:roles.map(role => { const [title,salary] = role.split('|'); return {title,salary}; }),
}));
export const majorById = Object.fromEntries(majors.map(major => [major.id, major]));
