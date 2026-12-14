// Demonstration records. Each group uses the same subject codes as majors.js.
const subjects = `engineering
auto|Automotive Service|Автодело|Диагностика автомобиля и обслуживание узлов|Автомеханик|Автоэлектрик
car|Automotive Engineering|Автомобилестроение|Конструирование шасси и испытания транспорта|Конструктор|Инженер испытаний
mec|Mechatronics|Мехатроника|Приводы, датчики и автоматизация производственных линий|Мехатроник|Инженер АСУ
cnc|Precision Manufacturing|Технология машиностроения|Обработка металла и программирование станков|Оператор ЧПУ|Технолог
weld|Welding Technology|Сварочное дело|Материалы, соединение металла и контроль качества|Сварщик|Дефектоскопист
civil|Civil Engineering|Строительство|Расчёт конструкций и организация стройки|Сметчик|Инженер ПТО
rail|Rail Transport|Железнодорожный транспорт|Подвижной состав и диспетчеризация|Диспетчер|Техник путей
power|Power Engineering|Энергетика|Электросети и распределение мощности|Энергетик|Инженер сетей
tel|Telecommunications|Телекоммуникации|Оптические линии и мобильные сети|Техник связи|Инженер связи
air|Aircraft Maintenance|Обслуживание воздушных судов|Авиационные системы и регламенты обслуживания|Авиатехник|Специалист по авионике
oil|Petroleum Engineering|Нефтегазовое дело|Геология и моделирование месторождений|Геолог|Инженер добычи
chem|Chemical Engineering|Химическая технология|Свойства материалов и промышленные процессы|Технолог производства|Инженер-химик
tech
soft|Software Engineering|Программная инженерия|Архитектура приложений и тестирование|Разработчик|Инженер QA
net|Computer Networks|Компьютерные сети|Сетевая инфраструктура и облачные сервисы|Системный администратор|Сетевой инженер
cy|Cybersecurity|Информационная безопасность|Защита данных и управление доступом|Аналитик безопасности|ИТ-аудитор
ai|Artificial Intelligence|Искусственный интеллект|Обучение моделей и компьютерное зрение|ML-инженер|Исследователь ИИ
game|Game Development|Разработка игр|Игровые движки, механики и прототипы|Геймдизайнер|Разработчик игр
is|Information Systems|Информационные системы|Базы данных и интеграция приложений|Системный аналитик|Консультант ERP
business
fin|Finance|Финансы|Оценка бизнеса и управление рисками|Финансовый аналитик|Риск-менеджер
acc|Accounting|Бухгалтерский учёт|Отчётность, налоги и аудит|Бухгалтер|Аудитор
ba|Business Administration|Управление бизнесом|Стратегия компании, команды и бюджеты|Менеджер проектов|Бизнес-аналитик
log|Supply Chain Management|Логистика|Транспортные маршруты, закупки и запасы|Логист|Специалист по закупкам
tour|Tourism|Туризм|Экономика туризма и разработка маршрутов|Гид|Туроператор
hotel|Hospitality Management|Гостиничное дело|Бронирование и управление отелем|Администратор отеля|Менеджер сервиса
creative
food|Culinary Arts|Поварское дело|Технология приготовления и разработка меню|Повар|Кондитер
gd|Graphic Design|Графический дизайн|Типографика и визуальная идентичность бренда|Графический дизайнер|Дизайнер упаковки
film|Film Production|Кинопроизводство|Сценарий, съёмка и монтаж|Оператор|Монтажёр
fashion|Fashion Design|Дизайн одежды|Конструирование и создание коллекций|Модельер|Конструктор одежды
interior|Interior Design|Дизайн интерьера|Планировка, свет и визуализация|Визуализатор|Дизайнер интерьера
pr|Public Relations|Связи с общественностью|Репутация и коммуникационные кампании|Пресс-секретарь|PR-менеджер
jour|Journalism|Журналистика|Интервью, проверка источников и редактура|Журналист|Редактор
society
law|Law|Юриспруденция|Анализ правовых систем и договоров|Юрист|Специалист по комплаенсу
lang|Translation Studies|Переводческое дело|Устный перевод и локализация|Переводчик|Локализатор
soc|Sociology|Социология|Опросы и полевые исследования|Социолог|Исследователь аудитории
pol|Political Science|Политология|Политические институты и общественная политика|Политолог|Аналитик
child|Early Childhood Education|Дошкольное образование|Развитие ребёнка через игру|Воспитатель|Методист
nurse|Nursing|Сестринское дело|Уход за пациентами и коммуникация|Медсестра|Координатор ухода
science
med|Medicine|Лечебное дело|Анатомия и клиническая практика|Врач|Клинический исследователь
pharm|Pharmacy|Фармация|Лекарственные формы и контроль качества|Фармацевт|Специалист по качеству
dent|Dentistry|Стоматология|Здоровье зубов и клиническая практика|Стоматолог|Исследователь материалов
vet|Veterinary Medicine|Ветеринария|Здоровье и профилактика болезней животных|Ветеринар|Ветеринарный инспектор
agr|Agronomy|Агрономия|Почвы, растениеводство и урожайность|Агроном|Агрохимик
phys|Physics|Физика|Механика, оптика и измерения|Физик|Инженер-оптик
geo|Geoscience|Геология|Строение Земли и полевые исследования|Геолог|Геофизик`;
const tracks={
 engineering:['cog','systems creative',23],tech:['code','systems discovery',31],
 business:['coins','enterprise people',22],creative:['pen','creative enterprise',19],
 society:['book','people discovery',18],science:['dna','discovery systems',24]
};
let field;
export const moreSubjects=[];
for(const row of subjects.split('\n')){
 if(tracks[row]){field=row;continue}
 const [id,name,ru,description,...roles]=row.split('|');
 const [icon,traits,base]=tracks[field];
 const low=base+id.charCodeAt(0)%5;
 moreSubjects.push([id,name,ru,field,icon,description+'.',traits,roles.map((title,i)=>title+'|'+(low+i*3)+'–'+(low*4+i*6))]);
}

const rows=`it
Рим|University of Rome Tor Vergata|econ ba fin med me law cs
Венеция|Ca’ Foscari University of Venice|ib lang econ env mkt ir cs
Рим|Sapienza University of Rome|arch med law psy cs
Рим|Roma Tre University|civil arch econ law
Милан|University of Milan|med vet agr pol
Милан|University of Milano-Bicocca|soc psy ds econ
Милан|Politecnico di Milano|me fashion interior gd arch
Турин|Politecnico di Torino|car me ae civil
Турин|University of Turin|law lang psy med
Падуя|University of Padua|psy agr phys me
Пиза|University of Pisa|cs phys vet me
Павия|University of Pavia|med pharm ee
Флоренция|University of Florence|arch agr law
Парма|University of Parma|me pharm econ
Верона|University of Verona|cs lang med
Бергамо|University of Bergamo|lang ba me
Брешиа|University of Brescia|civil me med
Неаполь|University of Naples Federico II|ae vet law
Сиена|University of Siena|med econ pol
Перуджа|University of Perugia|agr vet law
Тренто|University of Trento|mec soc cs
Триест|University of Trieste|lang ir phys
Генуя|University of Genoa|rob me log
Палермо|University of Palermo|tour arch agr
Бари|University of Bari Aldo Moro|vet med law
Катания|University of Catania|geo me med
Модена|University of Modena and Reggio Emilia|car me econ
Удине|University of Udine|lang agr cs
Кальяри|University of Cagliari|geo econ med
Феррара|University of Ferrara|law arch me
kz
Алматы|КазНУ имени аль-Фараби|ir jour law geo phys
Алматы|Satbayev University|oil geo me mec power
Алматы|КБТУ|oil is fin chem
Алматы|KIMEP University|ib acc fin mkt jour ir
Алматы|AlmaU|ba hotel log pr
Алматы|Narxoz University|econ acc law tour
Алматы|МУИТ IITU|cy tel soft
Алматы|КазНПУ имени Абая|edu child psy
Алматы|КазНМУ имени Асфендиярова|med pharm dent
Алматы|Академия гражданской авиации|air ae log
Астана|Astana IT University|soft ai cy
Астана|ЕНУ имени Гумилёва|ir jour civil
Астана|Nazarbayev University|med chem cs
Караганда|Карагандинский технический университет имени Сагинова|me geo car
Павлодар|Toraighyrov University|agr power me
Шымкент|ЮКУ имени Ауэзова|chem agr civil
Усть-Каменогорск|ВКТУ имени Серикбаева|me geo civil
Костанай|КРУ имени Байтұрсынұлы|vet agr edu
ru
Москва|Московский Политех|car gd me cnc
Москва|МАДИ|car civil log
Москва|МГТУ имени Баумана|me mec weld rob
Москва|НИУ ВШЭ|soc econ jour gd
Москва|РУДН|med agr ir lang
Москва|РЭУ имени Плеханова|mkt fin ba
Москва|МАИ|air ae rob
Санкт-Петербург|ИТМО|ai soft cy
Санкт-Петербург|СПбПУ Петра Великого|power me civil
Казань|Казанский федеральный университет|geo law med
Екатеринбург|УрФУ|me chem pr
Новосибирск|НГТУ НЭТИ|tel ee power
Томск|Томский политехнический университет|oil chem me
Самара|Самарский университет имени Королёва|ae me cs
Тольятти|Тольяттинский государственный университет|car weld me
Омск|ОмГТУ|oil tel me
Пермь|ПНИПУ|civil oil chem
Владивосток|ДВФУ|ir lang med
cn
Пекин|Beijing Jiaotong University|rail log civil
Пекин|Beijing Institute of Technology|car ae rob
Пекин|Beijing Language and Culture University|lang ir edu
Шанхай|Shanghai University|film me econ
Шанхай|Donghua University|fashion gd ib
Шанхай|Tongji University|car arch rail
Шанхай|Shanghai Maritime University|log ib me
Ухань|Wuhan University of Technology|car me log
Ухань|Central China Normal University|child psy edu
Сиань|Chang’an University|car civil geo
Ханчжоу|Zhejiang University of Technology|chem ib me
Ханчжоу|Hangzhou Dianzi University|ee tel acc
Нанкин|Nanjing University of Aeronautics and Astronautics|ae air me
Чжэньцзян|Jiangsu University|agr me car
Харбин|Harbin Engineering University|rob me power
Чэнду|Southwest Jiaotong University|rail civil ee
Гуанчжоу|Guangdong University of Foreign Studies|lang ib ir
Шэньчжэнь|Shenzhen University|arch fin cs
Сучжоу|Xi’an Jiaotong-Liverpool University|ib ds com
Нинбо|University of Nottingham Ningbo China|ib me ir
hu
Будапешт|Corvinus University of Budapest|ib fin mkt
Будапешт|Budapest University of Economics and Business|tour hotel acc
Будапешт|Óbuda University|mec me cs
Будапешт|ELTE|cs edu psy
Будапешт|Budapest Metropolitan University|film gd com
Дебрецен|University of Debrecen|agr med ib
Печ|University of Pécs|ba med arch
Сегед|University of Szeged|med pharm ir
Дьёр|Széchenyi István University|car log ba
Мишкольц|University of Miskolc|me geo law
uz
Ташкент|Westminster International University in Tashkent|fin ib is
Ташкент|Туринский политехнический университет в Ташкенте|car civil soft
Ташкент|Ташкентский университет информационных технологий|tel net cy
Ташкент|Университет мировой экономики и дипломатии|ir law econ
Самарканд|Самаркандский государственный университет|phys edu math
de
Аахен|FH Aachen|ae me ib
Зост|South Westphalia University of Applied Sciences|me agr ib
Клеве|Rhine-Waal University of Applied Sciences|env mec ib
Ингольштадт|Technische Hochschule Ingolstadt|car ai me
Дуйсбург|University of Duisburg-Essen|me econ soc
Бремен|University of Bremen|phys me soc
Йена|Friedrich Schiller University Jena|med psy phys
Кассель|University of Kassel|agr arch civil
Дрезден|TU Dresden|rail civil me
Карлсруэ|Karlsruhe Institute of Technology|power me cs
nl
Эйндховен|Fontys University of Applied Sciences|mec ib soft
Бреда|Breda University of Applied Sciences|game hotel tour
Арнем|HAN University of Applied Sciences|car log ib
Энсхеде|Saxion University of Applied Sciences|game me ib
Гронинген|Hanze University of Applied Sciences|gd me ib
Гаага|The Hague University of Applied Sciences|law ux ib
pl
Варшава|Warsaw University of Technology|civil ee me
Вроцлав|University of Wrocław|ir law soc
Лодзь|University of Lodz|econ mkt ib
Краков|AGH University of Krakow|geo me cs
Познань|Poznań University of Economics and Business|fin log ib
Гданьск|Gdańsk University of Technology|civil arch me
cz
Брно|Brno University of Technology|civil ee me
Прага|Prague University of Economics and Business|fin acc ib
Острава|VSB Technical University of Ostrava|geo me power
fi
Тампере|Tampere University|tel com civil
Лахти|LAB University of Applied Sciences|nurse gd ib
Оулу|University of Oulu|tel med edu
Хельсинки|Haaga-Helia University of Applied Sciences|hotel tour ib
fr
Страсбург|Université de Strasbourg|lang law chem
Лилль|Université de Lille|law soc econ
Гренобль|Université Grenoble Alpes|phys geo cs
Бордо|Université de Bordeaux|med law psy
Монпелье|Université de Montpellier|med pharm env
es
Гранада|Universidad de Granada|lang psy cs
Валенсия|Universitat de València|tour law econ
Аликанте|Universidad de Alicante|tour arch lang
Сарагоса|Universidad de Zaragoza|vet me law
pt
Авейру|University of Aveiro|tel env gd
Брага|University of Minho|civil me com
Коимбра|University of Coimbra|law med phys
tr
Анкара|Ankara University|law pol vet
Измир|Ege University|agr med com
Эскишехир|Anadolu University|edu tour com
Анталья|Akdeniz University|hotel tour med
Стамбул|Marmara University|ib law jour
my
Куала-Лумпур|Asia Pacific University|game cy soft
Субанг-Джая|Taylor’s University|hotel tour ba
Бандар-Санвей|Sunway University|fin acc film
Серданг|Universiti Putra Malaysia|vet agr env
Джорджтаун|Universiti Sains Malaysia|med pharm chem
kr
Пусан|Pusan National University|me ib med
Тэгу|Kyungpook National University|ee agr cs
Инчхон|Inha University|log ae me
Сеул|Sejong University|hotel tour game
Сеул|Hankuk University of Foreign Studies|lang ir ib
jp
Беппу|Ritsumeikan Asia Pacific University|tour ib ir
Нагоя|Nagoya Institute of Technology|me chem ee
Цукуба|University of Tsukuba|edu psy phys
Хиросима|Hiroshima University|edu med civil
gb
Ковентри|Coventry University|car me ib
Портсмут|University of Portsmouth|game civil law
Плимут|University of Plymouth|env nurse me
Лестер|De Montfort University|fashion gd mkt
Шеффилд|Sheffield Hallam University|hotel film tour
Гринвич|University of Greenwich|ba arch cs
Хатфилд|University of Hertfordshire|ae car game
Сток-он-Трент|University of Staffordshire|game film cy
us
Темпе|Arizona State University|jour ba me
Тампа|University of South Florida|fin nurse cs
Орландо|University of Central Florida|hotel ae film
Канзас-Сити|University of Missouri–Kansas City|dent ba cs
Дентон|University of North Texas|log jour mkt
Уичито|Wichita State University|ae me ba
Корваллис|Oregon State University|env agr me
Эймс|Iowa State University|agr vet me
Буффало|University at Buffalo|civil pharm cs
Сан-Хосе|San José State University|soft ee ba
Лонг-Бич|California State University Long Beach|film me nurse
Рино|University of Nevada Reno|geo jour civil
Ньюарк|University of Delaware|chem ib fin
Кент|Kent State University|fashion pr jour
Акрон|University of Akron|me chem acc
ca
Виннипег|University of Manitoba|agr civil nurse
Реджайна|University of Regina|oil jour ba
Сент-Джонс|Memorial University of Newfoundland|me geo nurse
Уинсор|University of Windsor|car me ba
Камлупс|Thompson Rivers University|tour nurse ba
Сент-Катаринс|Brock University|acc ba psy
au
Голд-Кост|Griffith University|hotel film tour
Вуллонгонг|University of Wollongong|civil cs ba
Ньюкасл|University of Newcastle|med me arch
Джилонг|Deakin University|com nurse ba
+kz
Алматы|Алматинский политехнический колледж|mec soft is net
Алматы|Алматинский автомеханический колледж|auto weld cnc
Алматы|Алматинский колледж энергетики и электронных технологий|power ee tel
Алматы|Алматинский колледж сервиса и технологий|fashion food hotel
Алматы|Алматинский государственный бизнес-колледж|acc fin mkt
Алматы|Высший медицинский колледж Алматы|nurse pharm
Астана|Высший политехнический колледж Астаны|soft tel net
Костанай|Костанайский политехнический высший колледж|power soft acc
Караганда|Карагандинский высший политехнический колледж|weld me power
Павлодар|Павлодарский машиностроительный колледж|cnc me weld
Кокшетау|Высший технический колледж Кокшетау|auto weld cnc
Актобе|Актюбинский колледж транспорта, коммуникаций и новых технологий|rail tel log
+ru
Москва|Колледж автомобильного транспорта № 9|auto log me
Москва|Колледж архитектуры, дизайна и реинжиниринга № 26|arch gd interior civil
Москва|Колледж связи № 54|tel net soft
Москва|Колледж Царицыно|hotel food tour
Москва|Колледж железнодорожного и городского транспорта|rail log power
Москва|Медицинский колледж № 1|nurse pharm
Санкт-Петербург|Петровский колледж|tour gd soft
Санкт-Петербург|Академия машиностроения имени Ж. Я. Котина|cnc mec weld
Казань|Казанский авиационно-технический колледж|air cnc me
Екатеринбург|Уральский политехнический колледж|weld me soft
Новосибирск|Новосибирский автотранспортный колледж|auto log
Тольятти|Тольяттинский машиностроительный колледж|auto cnc weld
+cn
Пекин|Beijing Polytechnic|mec me auto
Гуанчжоу|Guangzhou Civil Aviation College|air tel log
Нанкин|Nanjing Vocational Institute of Railway Technology|rail log ee
Шанхай|Shanghai Technical Institute of Electronics and Information|tel net ee
Ханчжоу|Zhejiang Technical Institute of Economics|log acc mkt
Нинбо|Ningbo Polytechnic|mec log ib
Циндао|Qingdao Technical College|hotel mec tour
Чэнду|Chengdu Aeronautic Polytechnic|air cnc mec
+ca
Торонто|Centennial College|auto air soft hotel
Лондон|Fanshawe College|film gd auto
Оттава|Algonquin College|game food net
Ванкувер|Vancouver Community College|food auto nurse
Китченер|Conestoga College|mec weld soft
Оквилл|Sheridan College|game film gd
Барри|Georgian College|auto hotel mec
Виннипег|Red River College Polytechnic|weld food civil
+us
Санта-Моника|Santa Monica College|film gd acc
Пасадина|Pasadena City College|auto nurse gd
Купертино|De Anza College|auto film cs
Сиэтл|Seattle Central College|food fashion net
Хьюстон|Houston Community College|weld auto acc
Портленд|Portland Community College|weld air auto
Чикаго|Harold Washington College|acc ba cs
Майами|Miami Dade College|film nurse cy
+gb
Эдинбург|Edinburgh College|gd food auto
Глазго|City of Glasgow College|food film gd
Лидс|Leeds City College|child auto food
+sg
Сингапур|Singapore Polytechnic|mec air ba
Сингапур|Ngee Ann Polytechnic|film nurse ba
Сингапур|Temasek Polytechnic|hotel interior air`;

let code;
export const additions=[];
for(const row of rows.split('\n')){
 if(!row.includes('|')){code=row;continue}
 const [city,name,subjects]=row.split('|');
 const college=code.startsWith('+'),country=code.replace('+','');
 const alias=name.includes('Foscari')?'Ка Фоскари Кафоскари Ca Foscari':name.includes('Tor Vergata')?'Тор Вергата':name.includes('Алматинский политехнический')?'Almaty Polytechnic College АПК':'';
 additions.push({id:country+'-'+name,name,city,college,country,programs:subjects.split(' '),
 short:alias+' '+name.split(' ').map(w=>w[0]).join(''),address:name+', '+city,
 known:(college?'Колледж':'Университет')+' · Программы приведены для примера. Сверьте их с учебным планом на сайте учреждения.',
 funding:'Уточните доступность стипендий в приёмной комиссии',
 requirements:[college?'Проверьте, после какого класса принимают и какой диплом выдают.':'Проверьте требования к аттестату и профильным предметам.',
 'Уточните язык обучения, сроки и документы для вашей страны.',college?'Узнайте, где проходит практика и сколько часов на неё отводят.':'Сравните обязательные модули, стоимость и условия финансирования.']});
}
