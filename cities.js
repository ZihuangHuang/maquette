/* cities.js: about 320 cities to choose from for the real sunlight. One line per country and time zone: its name in English and
   Mandarin, the zone, its hours ahead of Greenwich in winter time, then the cities with latitude and longitude. The first city of
   a zone is the one that is proposed to people whose device keeps that zone. tests/cities.js looks for blunders. */
const Cities = (() => {
  const TEXT = `China|中国|Asia/Shanghai|8|Shanghai,上海,31.23,121.47;Beijing,北京,39.90,116.41;Guangzhou,广州,23.13,113.26;Shenzhen,深圳,22.54,114.06;Tianjin,天津,39.13,117.20;Chongqing,重庆,29.56,106.55;Chengdu,成都,30.57,104.07;Hangzhou,杭州,30.27,120.16;Nanjing,南京,32.06,118.80;Wuhan,武汉,30.59,114.31;Xi'an,西安,34.34,108.94;Suzhou,苏州,31.30,120.58;Changsha,长沙,28.23,112.94;Zhengzhou,郑州,34.75,113.63;Jinan,济南,36.65,117.12;Qingdao,青岛,36.07,120.38;Shenyang,沈阳,41.81,123.43;Dalian,大连,38.91,121.61;Harbin,哈尔滨,45.80,126.53;Changchun,长春,43.82,125.32;Shijiazhuang,石家庄,38.04,114.51;Taiyuan,太原,37.87,112.55;Hohhot,呼和浩特,40.84,111.75;Hefei,合肥,31.82,117.23;Nanchang,南昌,28.68,115.86;Fuzhou,福州,26.07,119.30;Xiamen,厦门,24.48,118.09;Nanning,南宁,22.82,108.32;Haikou,海口,20.04,110.32;Sanya,三亚,18.25,109.51;Guiyang,贵阳,26.65,106.63;Kunming,昆明,24.88,102.83;Lhasa,拉萨,29.65,91.14;Lanzhou,兰州,36.06,103.83;Xining,西宁,36.62,101.78;Yinchuan,银川,38.49,106.23;Ningbo,宁波,29.87,121.55;Wuxi,无锡,31.49,120.31;Changzhou,常州,31.81,119.97;Nantong,南通,31.98,120.89;Xuzhou,徐州,34.26,117.19;Yangzhou,扬州,32.39,119.41;Wenzhou,温州,28.00,120.70;Shaoxing,绍兴,30.00,120.58;Jiaxing,嘉兴,30.75,120.76;Jinhua,金华,29.08,119.65;Taizhou,台州,28.66,121.42;Huzhou,湖州,30.89,120.09;Dongguan,东莞,23.02,113.75;Foshan,佛山,23.02,113.12;Zhuhai,珠海,22.27,113.58;Zhongshan,中山,22.52,113.39;Huizhou,惠州,23.11,114.42;Shantou,汕头,23.35,116.68;Zhanjiang,湛江,21.27,110.36;Quanzhou,泉州,24.87,118.68;Yantai,烟台,37.46,121.45;Weifang,潍坊,36.71,119.16;Weihai,威海,37.51,122.12;Linyi,临沂,35.10,118.36;Tangshan,唐山,39.63,118.18;Baoding,保定,38.87,115.46;Qinhuangdao,秦皇岛,39.94,119.60;Datong,大同,40.08,113.30;Baotou,包头,40.66,109.84;Ordos,鄂尔多斯,39.61,109.78;Luoyang,洛阳,34.62,112.45;Kaifeng,开封,34.80,114.31;Yichang,宜昌,30.69,111.29;Xiangyang,襄阳,32.01,112.12;Zhuzhou,株洲,27.83,113.13;Yueyang,岳阳,29.36,113.13;Zhangjiajie,张家界,29.12,110.48;Guilin,桂林,25.27,110.29;Liuzhou,柳州,24.33,109.43;Beihai,北海,21.48,109.12;Zunyi,遵义,27.73,106.93;Dali,大理,25.61,100.27;Lijiang,丽江,26.86,100.23;Mianyang,绵阳,31.47,104.68;Wuhu,芜湖,31.35,118.43;Huangshan,黄山,29.71,118.34;Jingdezhen,景德镇,29.27,117.18;Ganzhou,赣州,25.83,114.93;Anshan,鞍山,41.11,122.99;Jilin,吉林,43.84,126.55;Daqing,大庆,46.59,125.10;Mohe,漠河,52.97,122.54;Urumqi,乌鲁木齐,43.83,87.62;Kashgar,喀什,39.47,75.99
Hong Kong|香港|Asia/Hong_Kong|8|Hong Kong,香港,22.32,114.17
Macau|澳门|Asia/Macau|8|Macau,澳门,22.20,113.54
Taipei|台北|Asia/Taipei|8|Taipei,台北,25.03,121.57;Taichung,台中,24.15,120.67;Kaohsiung,高雄,22.63,120.30
Japan|日本|Asia/Tokyo|9|Tokyo,东京,35.68,139.69;Osaka,大阪,34.69,135.50;Kyoto,京都,35.01,135.77;Nagoya,名古屋,35.18,136.91;Fukuoka,福冈,33.59,130.40;Sapporo,札幌,43.06,141.35;Okinawa,冲绳,26.21,127.68
South Korea|韩国|Asia/Seoul|9|Seoul,首尔,37.57,126.98;Busan,釜山,35.18,129.08
North Korea|朝鲜|Asia/Pyongyang|9|Pyongyang,平壤,39.02,125.75
Mongolia|蒙古|Asia/Ulaanbaatar|8|Ulaanbaatar,乌兰巴托,47.89,106.91
Singapore|新加坡|Asia/Singapore|8|Singapore,新加坡,1.35,103.82
Malaysia|马来西亚|Asia/Kuala_Lumpur|8|Kuala Lumpur,吉隆坡,3.14,101.69;Penang,槟城,5.41,100.33;Johor Bahru,新山,1.49,103.74
Thailand|泰国|Asia/Bangkok|7|Bangkok,曼谷,13.76,100.50;Chiang Mai,清迈,18.79,98.98;Phuket,普吉,7.88,98.39
Vietnam|越南|Asia/Ho_Chi_Minh|7|Ho Chi Minh City,胡志明市,10.82,106.63;Hanoi,河内,21.03,105.85;Da Nang,岘港,16.05,108.20
Cambodia|柬埔寨|Asia/Phnom_Penh|7|Phnom Penh,金边,11.56,104.92
Laos|老挝|Asia/Vientiane|7|Vientiane,万象,17.97,102.63
Myanmar|缅甸|Asia/Yangon|6.5|Yangon,仰光,16.84,96.17
Philippines|菲律宾|Asia/Manila|8|Manila,马尼拉,14.60,120.98;Cebu,宿务,10.32,123.89
Indonesia|印度尼西亚|Asia/Jakarta|7|Jakarta,雅加达,-6.21,106.85;Surabaya,泗水,-7.26,112.75
Indonesia|印度尼西亚|Asia/Makassar|8|Bali,巴厘岛,-8.65,115.22;Makassar,望加锡,-5.15,119.43
India|印度|Asia/Kolkata|5.5|Mumbai,孟买,19.08,72.88;Delhi,德里,28.61,77.21;Bengaluru,班加罗尔,12.97,77.59;Kolkata,加尔各答,22.57,88.36;Chennai,金奈,13.08,80.27;Hyderabad,海得拉巴,17.39,78.49;Jaipur,斋浦尔,26.91,75.79
Pakistan|巴基斯坦|Asia/Karachi|5|Karachi,卡拉奇,24.86,67.01;Lahore,拉合尔,31.55,74.34;Islamabad,伊斯兰堡,33.68,73.05
Bangladesh|孟加拉国|Asia/Dhaka|6|Dhaka,达卡,23.81,90.41
Nepal|尼泊尔|Asia/Kathmandu|5.75|Kathmandu,加德满都,27.72,85.32
Sri Lanka|斯里兰卡|Asia/Colombo|5.5|Colombo,科伦坡,6.93,79.86
Maldives|马尔代夫|Indian/Maldives|5|Malé,马累,4.18,73.51
Kazakhstan|哈萨克斯坦|Asia/Almaty|5|Almaty,阿拉木图,43.24,76.89;Astana,阿斯塔纳,51.17,71.45
Uzbekistan|乌兹别克斯坦|Asia/Tashkent|5|Tashkent,塔什干,41.30,69.24
Iran|伊朗|Asia/Tehran|3.5|Tehran,德黑兰,35.69,51.39
Iraq|伊拉克|Asia/Baghdad|3|Baghdad,巴格达,33.31,44.37
United Arab Emirates|阿联酋|Asia/Dubai|4|Dubai,迪拜,25.20,55.27;Abu Dhabi,阿布扎比,24.45,54.38
Qatar|卡塔尔|Asia/Qatar|3|Doha,多哈,25.29,51.53
Kuwait|科威特|Asia/Kuwait|3|Kuwait City,科威特城,29.38,47.98
Saudi Arabia|沙特阿拉伯|Asia/Riyadh|3|Riyadh,利雅得,24.71,46.68;Jeddah,吉达,21.49,39.19
Israel|以色列|Asia/Jerusalem|2|Tel Aviv,特拉维夫,32.09,34.78;Jerusalem,耶路撒冷,31.77,35.21
Jordan|约旦|Asia/Amman|3|Amman,安曼,31.95,35.93
Lebanon|黎巴嫩|Asia/Beirut|2|Beirut,贝鲁特,33.89,35.50
Turkey|土耳其|Europe/Istanbul|3|Istanbul,伊斯坦布尔,41.01,28.98;Ankara,安卡拉,39.93,32.86
Russia|俄罗斯|Europe/Moscow|3|Moscow,莫斯科,55.76,37.62;Saint Petersburg,圣彼得堡,59.93,30.34;Murmansk,摩尔曼斯克,68.97,33.08
Russia|俄罗斯|Asia/Novosibirsk|7|Novosibirsk,新西伯利亚,55.03,82.92
Russia|俄罗斯|Asia/Vladivostok|10|Vladivostok,符拉迪沃斯托克,43.12,131.89
Ukraine|乌克兰|Europe/Kyiv|2|Kyiv,基辅,50.45,30.52
United Kingdom|英国|Europe/London|0|London,伦敦,51.51,-0.13;Manchester,曼彻斯特,53.48,-2.24;Birmingham,伯明翰,52.49,-1.89;Edinburgh,爱丁堡,55.95,-3.19;Glasgow,格拉斯哥,55.86,-4.25;Bristol,布里斯托,51.45,-2.59;Cambridge,剑桥,52.21,0.12
Ireland|爱尔兰|Europe/Dublin|0|Dublin,都柏林,53.35,-6.26
France|法国|Europe/Paris|1|Paris,巴黎,48.86,2.35;Lyon,里昂,45.76,4.84;Marseille,马赛,43.30,5.37;Bordeaux,波尔多,44.84,-0.58;Nice,尼斯,43.70,7.27;Strasbourg,斯特拉斯堡,48.57,7.75
Germany|德国|Europe/Berlin|1|Berlin,柏林,52.52,13.41;Munich,慕尼黑,48.14,11.58;Hamburg,汉堡,53.55,9.99;Frankfurt,法兰克福,50.11,8.68;Cologne,科隆,50.94,6.96;Stuttgart,斯图加特,48.78,9.18;Dresden,德累斯顿,51.05,13.74
Netherlands|荷兰|Europe/Amsterdam|1|Amsterdam,阿姆斯特丹,52.37,4.90;Rotterdam,鹿特丹,51.92,4.48
Belgium|比利时|Europe/Brussels|1|Brussels,布鲁塞尔,50.85,4.35
Luxembourg|卢森堡|Europe/Luxembourg|1|Luxembourg,卢森堡,49.61,6.13
Switzerland|瑞士|Europe/Zurich|1|Zurich,苏黎世,47.38,8.54;Geneva,日内瓦,46.20,6.14;Basel,巴塞尔,47.56,7.59
Austria|奥地利|Europe/Vienna|1|Vienna,维也纳,48.21,16.37;Salzburg,萨尔茨堡,47.81,13.06
Italy|意大利|Europe/Rome|1|Rome,罗马,41.90,12.50;Milan,米兰,45.46,9.19;Venice,威尼斯,45.44,12.32;Florence,佛罗伦萨,43.77,11.26;Naples,那不勒斯,40.85,14.27;Turin,都灵,45.07,7.69;Palermo,巴勒莫,38.12,13.36
Spain|西班牙|Europe/Madrid|1|Madrid,马德里,40.42,-3.70;Barcelona,巴塞罗那,41.39,2.17;Valencia,瓦伦西亚,39.47,-0.38;Seville,塞维利亚,37.39,-5.98
Portugal|葡萄牙|Europe/Lisbon|0|Lisbon,里斯本,38.72,-9.14;Porto,波尔图,41.15,-8.61
Denmark|丹麦|Europe/Copenhagen|1|Copenhagen,哥本哈根,55.68,12.57
Sweden|瑞典|Europe/Stockholm|1|Stockholm,斯德哥尔摩,59.33,18.07;Gothenburg,哥德堡,57.71,11.97
Norway|挪威|Europe/Oslo|1|Oslo,奥斯陆,59.91,10.75;Bergen,卑尔根,60.39,5.32;Tromsø,特罗姆瑟,69.65,18.96
Finland|芬兰|Europe/Helsinki|2|Helsinki,赫尔辛基,60.17,24.94;Rovaniemi,罗瓦涅米,66.50,25.73
Iceland|冰岛|Atlantic/Reykjavik|0|Reykjavik,雷克雅未克,64.15,-21.94
Poland|波兰|Europe/Warsaw|1|Warsaw,华沙,52.23,21.01;Krakow,克拉科夫,50.06,19.94
Czechia|捷克|Europe/Prague|1|Prague,布拉格,50.08,14.44
Hungary|匈牙利|Europe/Budapest|1|Budapest,布达佩斯,47.50,19.04
Romania|罗马尼亚|Europe/Bucharest|2|Bucharest,布加勒斯特,44.43,26.10
Bulgaria|保加利亚|Europe/Sofia|2|Sofia,索非亚,42.70,23.32
Greece|希腊|Europe/Athens|2|Athens,雅典,37.98,23.73;Santorini,圣托里尼,36.39,25.46
Serbia|塞尔维亚|Europe/Belgrade|1|Belgrade,贝尔格莱德,44.79,20.45
Croatia|克罗地亚|Europe/Zagreb|1|Zagreb,萨格勒布,45.81,15.98
Estonia|爱沙尼亚|Europe/Tallinn|2|Tallinn,塔林,59.44,24.75
Latvia|拉脱维亚|Europe/Riga|2|Riga,里加,56.95,24.11
Lithuania|立陶宛|Europe/Vilnius|2|Vilnius,维尔纽斯,54.69,25.28
Egypt|埃及|Africa/Cairo|2|Cairo,开罗,30.04,31.24
Morocco|摩洛哥|Africa/Casablanca|1|Casablanca,卡萨布兰卡,33.57,-7.59;Marrakesh,马拉喀什,31.63,-7.99
Tunisia|突尼斯|Africa/Tunis|1|Tunis,突尼斯,36.81,10.18
Algeria|阿尔及利亚|Africa/Algiers|1|Algiers,阿尔及尔,36.75,3.06
Nigeria|尼日利亚|Africa/Lagos|1|Lagos,拉各斯,6.52,3.38;Abuja,阿布贾,9.06,7.50
Ghana|加纳|Africa/Accra|0|Accra,阿克拉,5.60,-0.19
Senegal|塞内加尔|Africa/Dakar|0|Dakar,达喀尔,14.72,-17.47
Kenya|肯尼亚|Africa/Nairobi|3|Nairobi,内罗毕,-1.29,36.82
Ethiopia|埃塞俄比亚|Africa/Addis_Ababa|3|Addis Ababa,亚的斯亚贝巴,9.03,38.74
Tanzania|坦桑尼亚|Africa/Dar_es_Salaam|3|Dar es Salaam,达累斯萨拉姆,-6.79,39.21
Angola|安哥拉|Africa/Luanda|1|Luanda,罗安达,-8.84,13.23
South Africa|南非|Africa/Johannesburg|2|Johannesburg,约翰内斯堡,-26.20,28.05;Cape Town,开普敦,-33.92,18.42;Durban,德班,-29.86,31.02
Mauritius|毛里求斯|Indian/Mauritius|4|Port Louis,路易港,-20.16,57.50
Australia|澳大利亚|Australia/Sydney|10|Sydney,悉尼,-33.87,151.21;Canberra,堪培拉,-35.28,149.13
Australia|澳大利亚|Australia/Melbourne|10|Melbourne,墨尔本,-37.81,144.96
Australia|澳大利亚|Australia/Brisbane|10|Brisbane,布里斯班,-27.47,153.03;Gold Coast,黄金海岸,-28.00,153.43;Cairns,凯恩斯,-16.92,145.77
Australia|澳大利亚|Australia/Perth|8|Perth,珀斯,-31.95,115.86
Australia|澳大利亚|Australia/Adelaide|9.5|Adelaide,阿德莱德,-34.93,138.60
Australia|澳大利亚|Australia/Darwin|9.5|Darwin,达尔文,-12.46,130.84
Australia|澳大利亚|Australia/Hobart|10|Hobart,霍巴特,-42.88,147.33
New Zealand|新西兰|Pacific/Auckland|12|Auckland,奥克兰,-36.85,174.76;Wellington,惠灵顿,-41.29,174.78;Christchurch,基督城,-43.53,172.64;Queenstown,皇后镇,-45.03,168.66
Fiji|斐济|Pacific/Fiji|12|Suva,苏瓦,-18.14,178.44
United States|美国|America/New_York|-5|New York,纽约,40.71,-74.01;Boston,波士顿,42.36,-71.06;Washington,华盛顿,38.91,-77.04;Philadelphia,费城,39.95,-75.17;Miami,迈阿密,25.76,-80.19;Orlando,奥兰多,28.54,-81.38;Atlanta,亚特兰大,33.75,-84.39;Pittsburgh,匹兹堡,40.44,-80.00;Charlotte,夏洛特,35.23,-80.84;Columbus,哥伦布,39.96,-83.00
United States|美国|America/Detroit|-5|Detroit,底特律,42.33,-83.05
United States|美国|America/Chicago|-6|Chicago,芝加哥,41.88,-87.63;Houston,休斯敦,29.76,-95.37;Dallas,达拉斯,32.78,-96.80;Austin,奥斯汀,30.27,-97.74;New Orleans,新奥尔良,29.95,-90.07;Minneapolis,明尼阿波利斯,44.98,-93.27;Nashville,纳什维尔,36.16,-86.78;Kansas City,堪萨斯城,39.10,-94.58
United States|美国|America/Denver|-7|Denver,丹佛,39.74,-104.99;Salt Lake City,盐湖城,40.76,-111.89;Santa Fe,圣菲,35.69,-105.94
United States|美国|America/Phoenix|-7|Phoenix,凤凰城,33.45,-112.07
United States|美国|America/Los_Angeles|-8|Los Angeles,洛杉矶,34.05,-118.24;San Francisco,旧金山,37.77,-122.42;Seattle,西雅图,47.61,-122.33;San Diego,圣迭戈,32.72,-117.16;Las Vegas,拉斯维加斯,36.17,-115.14;Portland,波特兰,45.52,-122.68;San Jose,圣何塞,37.34,-121.89;Irvine,尔湾,33.68,-117.83
United States|美国|America/Anchorage|-9|Anchorage,安克雷奇,61.22,-149.90
United States|美国|Pacific/Honolulu|-10|Honolulu,檀香山,21.31,-157.86
Canada|加拿大|America/Toronto|-5|Toronto,多伦多,43.65,-79.38;Montreal,蒙特利尔,45.50,-73.57;Ottawa,渥太华,45.42,-75.70
Canada|加拿大|America/Vancouver|-8|Vancouver,温哥华,49.28,-123.12
Canada|加拿大|America/Edmonton|-7|Calgary,卡尔加里,51.05,-114.07;Edmonton,埃德蒙顿,53.55,-113.49
Canada|加拿大|America/Winnipeg|-6|Winnipeg,温尼伯,49.90,-97.14
Canada|加拿大|America/Halifax|-4|Halifax,哈利法克斯,44.65,-63.58
Mexico|墨西哥|America/Mexico_City|-6|Mexico City,墨西哥城,19.43,-99.13;Guadalajara,瓜达拉哈拉,20.67,-103.35
Mexico|墨西哥|America/Cancun|-5|Cancún,坎昆,21.16,-86.85
Cuba|古巴|America/Havana|-5|Havana,哈瓦那,23.11,-82.37
Puerto Rico|波多黎各|America/Puerto_Rico|-4|San Juan,圣胡安,18.47,-66.11
Costa Rica|哥斯达黎加|America/Costa_Rica|-6|San José,圣何塞,9.93,-84.08
Panama|巴拿马|America/Panama|-5|Panama City,巴拿马城,8.98,-79.52
Colombia|哥伦比亚|America/Bogota|-5|Bogotá,波哥大,4.71,-74.07;Medellín,麦德林,6.24,-75.58
Venezuela|委内瑞拉|America/Caracas|-4|Caracas,加拉加斯,10.48,-66.90
Ecuador|厄瓜多尔|America/Guayaquil|-5|Quito,基多,-0.18,-78.47;Guayaquil,瓜亚基尔,-2.17,-79.92
Peru|秘鲁|America/Lima|-5|Lima,利马,-12.05,-77.04;Cusco,库斯科,-13.53,-71.97
Bolivia|玻利维亚|America/La_Paz|-4|La Paz,拉巴斯,-16.49,-68.12
Chile|智利|America/Santiago|-4|Santiago,圣地亚哥,-33.45,-70.67
Argentina|阿根廷|America/Argentina/Buenos_Aires|-3|Buenos Aires,布宜诺斯艾利斯,-34.60,-58.38;Ushuaia,乌斯怀亚,-54.80,-68.30
Uruguay|乌拉圭|America/Montevideo|-3|Montevideo,蒙得维的亚,-34.90,-56.16
Brazil|巴西|America/Sao_Paulo|-3|São Paulo,圣保罗,-23.55,-46.63;Rio de Janeiro,里约热内卢,-22.91,-43.17;Brasília,巴西利亚,-15.79,-47.88;Curitiba,库里蒂巴,-25.43,-49.27`;
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f\s'’.-]/g, '').replace(/ø/g, 'o').toLowerCase();
  const LIST = TEXT.split('\n').flatMap(l => { const [en, cn, zone, off, all] = l.split('|'); return all.split(';').map(c => { const [a, b, lat, lon] = c.split(','), own = en === a || /^(Taipei|Macau|Hong Kong)$/.test(en); return { name: [a, b], land: own ? null : [en, cn], lat: +lat, lon: +lon, zone, off: +off, key: `${plain(a)} ${plain(b)}`, home: `${plain(en)} ${plain(cn)}` }; }); });
  // Cities whose name begins like what was typed come first, then those that contain it, then those of a country with that name
  function find(t, most = 40) { const q = plain(t); if (!q) return LIST.slice(0, most); const rank = c => c.key.split(' ').some(k => k.startsWith(q)) ? 0 : c.key.includes(q) ? 1 : c.home.split(' ').some(k => k.startsWith(q)) ? 2 : 9; return LIST.map(c => [rank(c), c]).filter(r => r[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, most).map(r => r[1]); }
  // Where a device probably is: its time zone names a city. Some browsers still use old names, and some zones have no city here:
  // then it is one whose clocks show the same in winter and in summer, the northern ones first
  const OLD = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Katmandu': 'Asia/Kathmandu', 'Europe/Kiev': 'Europe/Kyiv', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'Asia/Chongqing': 'Asia/Shanghai', 'Asia/Harbin': 'Asia/Shanghai', PRC: 'Asia/Shanghai', 'Asia/Urumqi': 'Asia/Shanghai', 'Asia/Kashgar': 'Asia/Shanghai', 'Asia/Macao': 'Asia/Macau' };
  function guess(zone, year = new Date().getFullYear()) { const z = OLD[zone] || zone, hit = LIST.find(c => c.zone === z); if (hit) return zone === 'Asia/Urumqi' ? LIST.find(c => c.name[0] === 'Urumqi') : hit; try { const a = Date.UTC(year, 0, 15), b = Date.UTC(year, 6, 15), f = (z, t) => Sun.ahead(z, NaN, t), x = [f(zone, a), f(zone, b)]; if (x.every(Number.isFinite)) return LIST.find(c => f(c.zone, a) === x[0] && f(c.zone, b) === x[1]) || LIST[0]; } catch {} return LIST[0]; }
  return { LIST, find, guess, plain };
})();
