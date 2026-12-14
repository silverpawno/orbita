import { majors } from './majors';
import { universitiesForMajor } from './universities';

export const traits = {
  systems: {label:'Системное мышление', what:'Вам интересно понимать, как устроены вещи, и доводить решение до рабочего состояния.', try:'Спроектируйте небольшой прототип и попробуйте исправить его слабое место.'},
  discovery: {label:'Исследовательский интерес', what:'Вам нравится проверять гипотезы, искать закономерности и раскладывать сложный вопрос на части.', try:'Возьмите открытый набор данных или наблюдение из жизни и проверьте одну гипотезу.'},
  creative: {label:'Творческое мышление', what:'Вам интересно придумывать формы, истории и способы взаимодействия с вещами.', try:'Переделайте интерфейс или сделайте визуальную историю и проверьте её на знакомых.'},
  people: {label:'Работа с людьми', what:'Вам важно понимать мотивацию людей, объяснять сложное и учитывать разные точки зрения.', try:'Проведите три коротких интервью и перескажите, что людям оказалось важнее всего.'},
  enterprise: {label:'Инициатива и стратегия', what:'Вам интересно выбирать приоритеты, вести переговоры и превращать идею в работающий проект.', try:'Сравните три решения одной проблемы и предложите план запуска лучшего.'},
  composure: {label:'Отношение к давлению', what:'Этот показатель отражает то, насколько комфортно вам принимать решения в условиях неопределённости.'},
};

export const questions = [
 ['systems','Мне нравится разбираться, почему техника или программа работает именно так.'],
 ['people','Когда возникает спор, мне хочется сначала понять мотивы обеих сторон.'],
 ['creative','Я легко придумываю несколько способов объяснить одну идею.'],
 ['discovery','Когда факт меня удивляет, я ищу данные, чтобы понять причину.'],
 ['enterprise','Мне интересно решать, кому нужен продукт и почему люди выберут именно его.'],
 ['composure','Когда план срывается, я обычно могу быстро определить следующий шаг.'],
 ['discovery','Таблицы и числа помогают мне думать, когда нужно сравнить варианты.'],
 ['creative','Я бы с удовольствием переделал неудобное приложение или плохо оформленную страницу.'],
 ['systems','Мне быстро надоедает искать причину технической ошибки.',true],
 ['people','Я бы хотел, чтобы в моей работе было место для бесед, интервью или обучения людей.'],
 ['composure','Если сроки резко сокращаются, мне сложно решать, чем можно пожертвовать.',true],
 ['enterprise','Я с удовольствием возьму ответственность за решение, даже если мнения команды разделились.'],
 ['creative','Когда задача открытая, я предпочитаю готовый образец и редко пробую свою версию.',true],
 ['systems','Мне хочется понять, как связаны части системы, прежде чем что-то менять.'],
 ['people','Если бы зарплата была одинаковой, я бы выбрал работу с ощутимым эффектом для конкретных людей.'],
 ['discovery','Если задача понятна, мне редко хочется перепроверять исходные предположения.',true],
 ['enterprise','Мне нравится объяснять, зачем проекту нужны ресурсы и что он даст взамен.'],
 ['composure','После критики черновика я могу вернуться к работе и отделить замечания от эмоций.'],
 ['systems','Я готов долго улучшать конструкцию или код, если могу проверить результат.'],
 ['creative','Мне хочется, чтобы результат работы выражал мой взгляд, например через текст, форму или визуал.'],
 ['people','В командной работе я предпочёл бы свою задачу с минимумом общения.',true],
 ['enterprise','Планирование бюджета и сроков я почти всегда предпочёл бы поручить кому-то другому.',true],
 ['discovery','Я бы взял задачу, где ответ неизвестен и придётся проверить несколько гипотез.'],
 ['composure','Когда исход пока неясен, я могу двигаться маленькими шагами и пересматривать план по мере работы.'],
];

export const options = ['Совсем не про меня','Скорее не про меня','Зависит от ситуации','Скорее про меня','Точно про меня'];

export function analyzeCareer(answers) {
  const sums = Object.fromEntries(Object.keys(traits).map(key => [key,0]));
  questions.forEach(([key,, reverse], i) => { sums[key] += reverse ? 4 - answers[i] : answers[i]; });
  const scores = Object.fromEntries(Object.entries(sums).map(([key,score]) => [key,Math.round(score / 16 * 100)]));
  const ranked = Object.keys(scores).filter(key => key !== 'composure').sort((a,b) => scores[b] - scores[a]);
  const best = ranked[0];
  const second = ranked[1];
  const positions = Object.fromEntries(ranked.map((key,index) => [key,index]));
  const recommendations = majors.map(major => ({
    major,
    match: scores[major.traits[0]] * 0.65 + scores[major.traits[1]] * 0.35,
  })).sort((a,b) => b.match - a.match || positions[a.major.traits[0]] - positions[b.major.traits[0]]);
  const diverse = recommendations.find(item => item.major.traits[0] === second);
  const top = recommendations.slice(0,4);
  if (diverse && diverse.match >= top[3].match - 12 && !top.includes(diverse)) top[3] = diverse;
  return {
    best, second, scores,
    balanced: scores[best] - scores[ranked.at(-1)] < 13,
    recommendations: top.map(({major}) => {
      const schools = [...universitiesForMajor(major.id)].sort((a,b) => (a.rank??Infinity) - (b.rank??Infinity));
      const mostAccessible = [...schools].sort((a,b) => b.acceptance - a.acceptance)[0];
      return {major, schools:[...new Set([...schools.slice(0,2),schools.find(s=>s.college) ?? mostAccessible])].filter(Boolean)};
    }),
  };
}
