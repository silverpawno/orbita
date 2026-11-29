export type Language = "ru" | "en";
export type LocalText = readonly [ru: string, en: string];
export type Role = "tech" | "design" | "business";
export type Intent = "idea" | "team";
export const ROLES: Role[] = ["tech", "design", "business"];
export const ROLE_LABELS: Record<Role, LocalText> = {
  tech: ["Разработка / ИИ", "Development / AI"],
  design: ["Дизайн / Контент / TikTok", "Design / Content / TikTok"],
  business: ["Бизнес / Маркетинг", "Business / Marketing"],
};
export const REGISTRATION_ROLES: Record<Role, LocalText> = {
  ...ROLE_LABELS,
  tech: ["Разработчик / ИИ", "Developer / AI"],
  business: ["Идея / Бизнес / Продажи", "Ideas / Business / Sales"],
};
export const INTENTS: Record<Intent, LocalText> = {
  idea: ["У меня есть идея проекта", "I have a project idea"],
  team: ["Ищу команду", "I’m looking for a team"],
};

export const WEEKS: { title: LocalText; task: LocalText; proof: LocalText; checks: LocalText[] }[] = [
  {
    title: ["Проверь идею", "Validate your idea"],
    task: ["Опроси 10 людей, которым знакома проблема. Узнай, как они решают её сейчас.", "Talk to 10 people who face the problem. Ask how they solve it today."],
    proof: ["Ссылка на документ с итогами 10 опросов и короткий вывод о том, какую проблему берёшь в работу.", "A link to your 10 interview notes and a short summary of the problem you’ll tackle."],
    checks: [["Проведи 10 опросов", "Run 10 interviews"], ["Собери ответы в один документ", "Collect the answers in one document"], ["Сформулируй проблему одним предложением", "Describe the problem in one sentence"]],
  },
  {
    title: ["Собери прототип", "Build a prototype"],
    task: ["Сделай одну функцию, которая решает главную проблему. Дай нескольким людям попробовать её.", "Build one feature that solves the main problem. Let a few people try it."],
    proof: ["Ссылка на работающий сайт или прототип и короткое описание того, что уже можно попробовать.", "A link to your live site or prototype and a short description of what visitors can try."],
    checks: [["Собери основной сценарий", "Build the core flow"], ["Опубликуй прототип", "Publish the prototype"], ["Покажи его первым пользователям", "Get it in front of early users"]],
  },
  {
    title: ["Приведи 100 пользователей", "Get 100 users"],
    task: ["Расскажи о проекте в соцсетях. Пробуй разные форматы и следи, откуда приходят люди.", "Share your project on social media. Test different formats and track where people come from."],
    proof: ["Ссылка на отчёт с публикациями и статистикой первых 100 пользователей. Напиши, что сработало лучше всего.", "A link to your posts and analytics for the first 100 users. Explain which approach worked best."],
    checks: [["Опубликуй материалы в соцсетях", "Publish posts on social media"], ["Дойди до 100 пользователей", "Reach 100 users"], ["Сохрани статистику по источникам", "Save analytics by source"]],
  },
  {
    title: ["Покажи результат", "Present your results"],
    task: ["Подготовь короткую демонстрацию. Покажи, что изменилось за 28 дней и что ты сделал для проекта.", "Prepare a short demo. Show what changed in 28 days and what you contributed."],
    proof: ["Ссылка на видео защиты или презентацию с итогами, цифрами и следующим шагом проекта.", "A link to a demo video or slide deck with the results, numbers, and your next step."],
    checks: [["Собери цифры и результаты", "Collect the results and metrics"], ["Запиши демо или собери презентацию", "Record a demo or build a deck"], ["Опиши свой вклад и следующий шаг", "Describe your contribution and next step"]],
  },
];

export type SeedProject = {
  id: string;
  name: string;
  summary: LocalText;
  example: LocalText;
  category: LocalText;
  needs: Role | null;
  weeks: number;
  votes: number;
  tone: number;
};

export const SEED: SeedProject[] = [
  { id: "loopnote", name: "LoopNote", category: ["Учёба", "Education"], summary: ["Превращает конспект пары в короткий план повторения перед экзаменом.", "Turns class notes into a short revision plan before an exam."], example: ["Загрузить конспект → выделить главные темы → повторить по карточкам.", "Upload notes → spot the main topics → revise with flashcards."], needs: "design", weeks: 3, votes: 68, tone: 0 },
  { id: "kinetic", name: "Kinetic", category: ["Креаторы", "Creators"], summary: ["Помогает студентам найти студию или взять оборудование для съёмки на день.", "Helps students find a studio or borrow filming gear for a day."], example: ["Выбрать район → посмотреть свободные студии → предложить время.", "Pick a district → see available studios → propose a time."], needs: "tech", weeks: 2, votes: 53, tone: 1 },
  { id: "second-serve", name: "Second Serve", category: ["Еда", "Food"], summary: ["Показывает, где рядом с кампусом забрать выпечку со скидкой перед закрытием.", "Shows where to pick up discounted pastries near campus before closing."], example: ["Найти кафе → выбрать набор → забрать его после пар.", "Find a café → choose a bundle → pick it up after class."], needs: "business", weeks: 2, votes: 47, tone: 2 },
  { id: "pocket-lab", name: "Pocket Lab", category: ["Учёба", "Education"], summary: ["Простые опыты по физике с помощью датчиков телефона и вещей из дома.", "Simple physics experiments using phone sensors and everyday items."], example: ["Выбрать опыт → измерить ускорение → сравнить результаты.", "Choose an experiment → measure acceleration → compare results."], needs: "design", weeks: 2, votes: 35, tone: 3 },
  { id: "quiet-hours", name: "Quiet Hours", category: ["Город", "City life"], summary: ["Карта тихих мест для учёбы с розетками, Wi-Fi и временем, когда меньше людей.", "A map of quiet study spots with power outlets, Wi-Fi, and off-peak hours."], example: ["Указать район → включить фильтр по розеткам → найти тихий стол.", "Choose a district → filter for outlets → find a quiet table."], needs: "business", weeks: 1, votes: 29, tone: 1 },
  { id: "shelf-club", name: "Shelf Club", category: ["Маркетплейс", "Marketplace"], summary: ["Обмен учебниками и методичками между студентами одного колледжа.", "A textbook and study-guide swap for students at the same college."], example: ["Найти учебник → предложить обмен → договориться на перемене.", "Find a textbook → propose a swap → meet between classes."], needs: null, weeks: 1, votes: 23, tone: 2 },
  { id: "lineup", name: "Lineup", category: ["Спорт", "Sports"], summary: ["Закрывает последнее свободное место на дворовый футбол или баскетбол.", "Fills the last open spot in nearby pickup football or basketball games."], example: ["Выбрать спорт → найти игру рядом → занять свободное место.", "Pick a sport → find a nearby game → take the open spot."], needs: "tech", weeks: 1, votes: 19, tone: 0 },
  { id: "fieldwork", name: "Fieldwork", category: ["Карьера", "Careers"], summary: ["Собирает короткие задания от местного бизнеса для первого проекта в портфолио.", "Collects small briefs from local businesses for a first portfolio project."], example: ["Выбрать задачу → связаться с заказчиком → собрать первый кейс.", "Choose a brief → meet the client → build a first case study."], needs: "design", weeks: 1, votes: 12, tone: 3 },
  { id: "transit-zine", name: "Transit Zine", category: ["Медиа", "Media"], summary: ["Городской журнал, где каждый выпуск строится вокруг трёх остановок одного маршрута.", "A city zine where every issue follows three stops on one bus route."], example: ["Выбрать маршрут → открыть истории → сохранить места для прогулки.", "Pick a route → read the stories → save spots for a walk."], needs: "tech", weeks: 0, votes: 7, tone: 0 },
];

export const PEOPLE: { name: LocalText; role: Role; city: LocalText; skills: string[]; pitch: LocalText; telegram: string }[] = [
  { name: ["Алихан С.", "Alikhan S."], role: "design", city: ["Алматы", "Almaty"], skills: ["Figma", "TikTok"], pitch: ["Снимаю ролики и собираю визуал. Ищу разработчика для Kinetic.", "I make short videos and design visuals. Looking for a developer for Kinetic."], telegram: "orbita_demo_alikhan" },
  { name: ["Мира К.", "Mira K."], role: "tech", city: ["Прага", "Prague"], skills: ["Next.js", "TypeScript"], pitch: ["Собираю Pocket Lab. Хочу найти дизайнера, который любит объяснять сложное простыми словами.", "I’m building Pocket Lab and looking for a designer who can explain tricky ideas simply."], telegram: "orbita_demo_mira" },
  { name: ["Данияр Т.", "Daniyar T."], role: "business", city: ["Астана", "Astana"], skills: ["Outreach", "Sales"], pitch: ["Договариваюсь с кафе для Second Serve. Могу взять интервью и продажи.", "I’m onboarding cafés for Second Serve. I can lead interviews and sales."], telegram: "orbita_demo_daniyar" },
  { name: ["София Л.", "Sofia L."], role: "design", city: ["Милан", "Milan"], skills: ["Figma", "Motion"], pitch: ["Люблю делать быстрые интерфейсы и снимать демо. Ищу команду на 4 недели.", "I like prototyping interfaces and recording demos. Looking for a crew for four weeks."], telegram: "orbita_demo_sofia" },
  { name: ["Амина Р.", "Amina R."], role: "tech", city: ["Ташкент", "Tashkent"], skills: ["Python", "Data"], pitch: ["Могу собрать небольшую веб-версию продукта или настроить аналитику.", "I can build a small web app or set up analytics for a team."], telegram: "orbita_demo_amina" },
  { name: ["Лейла Б.", "Leyla B."], role: "business", city: ["Баку", "Baku"], skills: ["Research", "Community"], pitch: ["Хочу помочь команде найти первых пользователей и разобрать обратную связь.", "I want to help a team find its first users and make sense of feedback."], telegram: "orbita_demo_leyla" },
];
