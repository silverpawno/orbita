import {additions} from './atlas.js';
export const countries = {
  tr:{name:'Турция',flag:'🇹🇷',hot:false},
  pt:{name:'Португалия',flag:'🇵🇹',hot:false},
  es:{name:'Испания',flag:'🇪🇸',hot:false},
  fr:{name:'Франция',flag:'🇫🇷',hot:false},
  pl:{name:'Польша',flag:'🇵🇱',hot:false},
  hu:{name:'Венгрия',flag:'🇭🇺',hot:false},
  uz:{name:'Узбекистан',flag:'🇺🇿',hot:false},
  cn:{name:'Китай',flag:'🇨🇳',hot:true},
  ru:{name:'Россия',flag:'🇷🇺',hot:false},
  kz:{name:'Казахстан',flag:'🇰🇿',hot:true},
  us:{name:'США', flag:'🇺🇸',hot:true},
  gb:{name:'Великобритания',flag:'🇬🇧',hot:true},
  ca:{name:'Канада',flag:'🇨🇦',hot:true},
  ch:{name:'Швейцария',flag:'🇨🇭'},
  sg:{name:'Сингапур',flag:'🇸🇬'},
  au:{name:'Австралия',flag:'🇦🇺'},
  de:{name:'Германия',flag:'🇩🇪',hot:true},
  it:{name:'Италия',flag:'🇮🇹',hot:true},
  jp:{name:'Япония',flag:'🇯🇵'},
  kr:{name:'Южная Корея',flag:'🇰🇷'},
  nl:{name:'Нидерланды',flag:'🇳🇱'},
  fi:{name:'Финляндия',flag:'🇫🇮'},
  cz:{name:'Чехия',flag:'🇨🇿'},
  my:{name:'Малайзия',flag:'🇲🇾'},
};

const entries = [
 ['mit','Massachusetts Institute of Technology','MIT','us','Кембридж','77 Massachusetts Avenue, Cambridge, MA, USA',1,5,'Высокая конкуренция','Робототехника, вычисления и прикладные инженерные исследования.','Помощь по финансовой потребности','cs ds me ee ae bio rob math','Massachusetts_Institute_of_Technology','#6651a9'],
 ['oxford','University of Oxford','Oxford','gb','Оксфорд','Wellington Square, Oxford, UK',3,17,'Высокая конкуренция','Коллегиальная система, исследования и обучение в малых группах.','Ограниченное число конкурсных стипендий','cs me ee psy econ ir edu math','University_of_Oxford','#564b95'],
 ['toronto','University of Toronto','U of T','ca','Торонто','27 King’s College Circle, Toronto, ON, Canada',25,43,'Конкурсный','Сильные исследования в области ИИ, наук о жизни и городских исследований.','Конкурсные стипендии для иностранных студентов','cs ds me ee bio psy env econ arch','University_of_Toronto','#356580'],
 ['cornell','Cornell University','Cornell','us','Итака','144 East Avenue, Ithaca, NY, USA',16,8,'Высокая конкуренция','Вуз Лиги Плюща, известный архитектурой, прикладными науками и инженерией.','Помощь по финансовой потребности','cs me ee ae bio arch env econ com','Cornell_University','#854e66'],
 ['eth','ETH Zürich','ETH Zürich','ch','Цюрих','Rämistrasse 101, Zürich, Switzerland',7,29,'Конкурсный','Инженерная школа с сильными лабораториями, математикой и робототехникой.','Поддержка зависит от программы и уровня обучения','cs ds me ee arch env rob math','ETH_Zurich','#456d9b'],
 ['nus','National University of Singapore','NUS','sg','Сингапур','21 Lower Kent Ridge Road, Singapore',8,12,'Высокая конкуренция','Технологии, бизнес и исследовательские проекты в Азиатско-Тихоокеанском регионе.','Конкурсные стипендии и программы субсидирования','cs ds ee me ib mkt com psy','National_University_of_Singapore','#7963a1'],
 ['melbourne','University of Melbourne','Melbourne','au','Мельбурн','Grattan Street, Parkville VIC, Australia',19,62,'Конкурсный','Междисциплинарная модель обучения, дизайн, бизнес и гуманитарные науки.','Конкурсные скидки на обучение','ds arch psy econ env com edu','University_of_Melbourne','#756091'],
 ['tum','Technical University of Munich','TUM','de','Мюнхен','Arcisstraße 21, München, Germany',22,35,'Конкурсный','Инженерия, партнерства с индустрией и прикладные лаборатории.','Отдельные фонды и конкурсные стипендии','cs ds me ee ae bio rob arch math','Technical_University_of_Munich','#4c7290'],
 ['bologna','University of Bologna','Unibo','it','Болонья','Via Zamboni 33, Bologna, Italy',138,58,'Зависит от программы','Исторический университет с сильными международными и социальными программами.','Региональная и конкурсная поддержка','cs ds ib econ ir com edu env','University_of_Bologna','#9a636a'],
 ['tokyo','University of Tokyo','UTokyo','jp','Токио','7 Chome-3-1 Hongo, Bunkyo City, Tokyo, Japan',32,30,'Высокая конкуренция','Фундаментальная наука, инженерные исследования и связи с японской индустрией.','Государственные и университетские конкурсы','cs me ee ae arch env econ math','University_of_Tokyo','#637987'],
 ['yonsei','Yonsei University','Yonsei','kr','Сеул','50 Yonsei-ro, Seodaemun-gu, Seoul, South Korea',50,19,'Высокая конкуренция','Международные программы, изучение Восточной Азии и современный городской кампус.','Конкурсные стипендии и скидки','ib econ ir com psy bio','Yonsei_University','#5967a2'],
 ['delft','Delft University of Technology','TU Delft','nl','Делфт','Mekelweg 5, Delft, Netherlands',47,38,'Конкурсный','Дизайн, инфраструктура, устойчивые технологии и аэрокосмическая инженерия.','Поддержка различается по уровню обучения','ae me ee cs arch ux rob','Delft_University_of_Technology','#536d8c'],
 ['aalto','Aalto University','Aalto','fi','Эспоо','Otakaari 1, Espoo, Finland',113,24,'Конкурсный','Совместные проекты студентов дизайна, бизнеса и технологий.','Отдельные конкурсные освобождения от платы','ux ib mkt cs ds arch me','Aalto_University','#88617e'],
 ['masaryk','Masaryk University','MUNI','cz','Брно','Žerotínovo náměstí 9, Brno, Czechia',430,60,'Зависит от программы','Широкий выбор прикладных исследований, гуманитарных и общественных программ.','Точечная поддержка по программам','cs ds econ com psy ir edu','Masaryk_University','#585984'],
 ['utm','Universiti Teknologi Malaysia','UTM','my','Джохор-Бару','Jalan Iman, 81310 Skudai, Johor, Malaysia',181,67,'Зависит от программы','Инженерные специальности, технологии и практическая работа в проектах.','Конкурсные стипендии и скидки по условиям вуза','me ee cs ae arch rob ib','Universiti_Teknologi_Malaysia','#7a5969'],
];

export const universities = entries.map(([id,name,short,country,city,address,rank,acceptance,competition,known,funding,programs,wiki,color]) => ({
  id,name,short,country,city,address,rank,acceptance,competition,known,funding,wiki,color,
  programs:programs.split(' '),
  requirements: [
    'Аттестат или диплом и выписка с оценками. Для отдельных программ нужны профильные предметы.',
    country === 'ch' || country === 'de' || country === 'jp' || country === 'cz'
      ? 'Подтверждение языка конкретной программы. В каталоге могут быть направления на местном языке.'
      : 'Для англоязычных программ обычно нужен сертификат английского или подтверждение освобождения.',
    programs.includes('arch') || programs.includes('ux')
      ? 'На части творческих программ может потребоваться портфолио или вступительное задание.'
      : 'По условиям программы могут потребоваться эссе, рекомендации, тест или собеседование.',
  ],
})).concat(additions);
export const universityById = Object.fromEntries(universities.map(university => [university.id, university]));
export const universitiesForMajor = id => universities.filter(university => university.programs.includes(id));
