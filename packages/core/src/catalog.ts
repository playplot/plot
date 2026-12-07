// 108 public figures for ALTER: [name, bio, group, followers (approximate, for the game), Wikimedia Commons photo file, opening post].
// Photos are freely licensed Wikimedia Commons files, loaded only when real photos are on.
// Generated once from the old celebs.js; edit here from now on.

export type Group = "pop" | "hiphop" | "film" | "sport" | "kpop" | "tech" | "creators" | "arab" | "gaming" | "leaders";
export type Celeb = [name: string, bio: string, group: Group, followers: number, photo: string, firstPost: string];
/** [name, setting, goal, starting followers, star groups, own cast [name, bio, first post, trust]] */
export type Preset = [name: string, setting: string, goal: string, followers: number, groups: Group[], own: [string, string, string, number][]];

export const groups: Record<Group, string> = {"pop":"Pop","hiphop":"Hip-hop & R&B","film":"Hollywood","sport":"Sports","kpop":"K-pop","tech":"Tech & business","creators":"Creators","arab":"Arab stars","gaming":"Gaming","leaders":"World leaders"};

export const celebs: Celeb[] = [
  ["Taylor Swift","Singer-songwriter · Eras era forever","pop",95000000,"Taylor Swift at the 2023 MTV Video Music Awards (3).png","Writing something new tonight. You’ll hear it when it’s ready."],
  ["Beyoncé","Artist · Cowboy Carter","pop",15000000,"Beyoncé - Tottenham Hotspur Stadium - 1st June 2023 (10 of 118) (52946364598) (best crop).jpg","Grateful for every single person in that stadium last night."],
  ["Rihanna","Fenty · Savage X Fenty","pop",108000000,"Rihanna visits U.S. Embassy in Barbados 2024 (cropped).jpg","Y’all keep asking about the album. I keep laughing."],
  ["Ariana Grande","Singer · actress · r.e.m. beauty","pop",80000000,"ArianaGrande-byPhilipRomano2.jpg","thank u for the sweetest messages today 🤍"],
  ["Billie Eilish","Singer-songwriter · with Finneas","pop",9000000,"BillieEilishO2140725-39 - 54665577407 (cropped).jpg","tour rehearsals are making me lose my mind in the best way"],
  ["Dua Lipa","Singer · Radical Optimism","pop",10000000,"Dua Lipa-69798 (cropped).jpg","Book club pick for the month is up. Tell me what you think."],
  ["Selena Gomez","Singer · actress · Rare Beauty","pop",65000000,"Selena Gomez at the 2024 Toronto International Film Festival 10 (cropped).jpg","Be kind to yourself today. I’m trying too."],
  ["Justin Bieber","Singer","pop",110000000,"P20260719DT-1213 President Donald J. Trump and First Lady Melania Trump attend the FIFA World Cup Final (cropped 2).jpg","Studio all night. Feeling good about this one."],
  ["Ed Sheeran","Singer-songwriter · loop pedal enthusiast","pop",20000000,"Ed Sheeran-6886 (cropped).jpg","Played a pub gig nobody knew about. Best night in ages."],
  ["Harry Styles","Singer · actor","pop",38000000,"HarryStylesWembley170623 (14 of 93) (52982076132) (cropped).jpg","Treat people with kindness. Still true."],
  ["The Weeknd","Artist · After Hours","pop",25000000,"The Weeknd Portrait by Brian Ziff.jpg","Closing one chapter. The next one is darker."],
  ["Lady Gaga","Artist · Haus Labs","pop",84000000,"Lady Gaga at Oscars 2016.jpg","Little Monsters, I see every message. I love you."],
  ["Katy Perry","Singer · pop royalty","pop",105000000,"Katy Perry 2026 Tribeca Film Festival (cropped 1).jpg","Who’s ready for some fun this weekend? 🎤"],
  ["Olivia Rodrigo","Singer-songwriter · GUTS","pop",4000000,"Glasto2025-546 (cropped 2).jpg","just wrote the most dramatic bridge of my life lol"],
  ["Sabrina Carpenter","Singer · Short n’ Sweet","pop",3000000,"Sabrina Carpenter - O2 Arena 2025 - 086 (cropped 2).jpg","espresso count today: too many. regrets: none."],
  ["Shawn Mendes","Singer-songwriter","pop",16000000,"191125 Shawn Mendes at the 2019 American Music Awards.png","Taking it slow this week. Guitar, coffee, quiet."],
  ["Camila Cabello","Singer · C,XOXO","pop",12000000,"27th Latin GRAMMY Awards - Red Carpet 0261 - Camila Cabello (cropped).jpg","Miami nights hit different. New music soon."],
  ["Miley Cyrus","Singer · Flowers","pop",45000000,"Miley Cyrus Grammy Awards 2024 (cropped).png","Bought myself flowers again. Highly recommend."],
  ["Charli XCX","Artist · brat","pop",4000000,"Charli xcx at Berlinale 2026-1.jpg","it’s giving another sleepless club night"],
  ["Bruno Mars","Singer · producer · showman","pop",55000000,"BrunoMars24KMagicWorldTourLive (cropped).jpg","Silk Sonic who? Just kidding. Or am I."],
  ["Drake","Rapper · OVO","hiphop",40000000,"Drake July 2016.jpg","Toronto stand up. More coming than you think."],
  ["Kendrick Lamar","Rapper · pgLang","hiphop",13000000,"Pulitzer2018-portraits-kendrick-lamar.jpg","Words matter. Choose them carefully."],
  ["Travis Scott","Rapper · Cactus Jack","hiphop",17000000,"TravisScott-byPhilipRomano.jpg","Rage mode activated for tonight’s show."],
  ["Nicki Minaj","Rapper · Queen of rap","hiphop",27000000,"Nicki Minaj 2025 (3x4 cropped).jpg","Barbz, you already know what time it is."],
  ["Cardi B","Rapper · Bronx","hiphop",27000000,"Cardi B at 2026 Essence Festival of Culture 02 (cropped) (cropped).jpg","Okurrr I’m not playing with y’all today 😂"],
  ["SZA","Singer-songwriter · SOS","hiphop",4000000,"KendrickSZASPurs230725-19 - 54683179509 (cropped) (cropped).jpg","Lana tour stories later. Mostly naps."],
  ["Doja Cat","Rapper · singer","hiphop",5000000,"DojaCatO2140624 (87 of 105) (53792876988) (cropped).jpg","I will not be explaining that last post."],
  ["Post Malone","Singer · rapper · country now","hiphop",13000000,"Post Malone July 2021 (cropped).jpg","Cheers to everybody having a good day."],
  ["Megan Thee Stallion","Rapper · Hotties forever","hiphop",8000000,"Megan Thee Stallion Adweek 02.jpg","Real hot girl hours. Who’s up?"],
  ["Bad Bunny","Artista · Puerto Rico","hiphop",8000000,"Bad Bunny 2019 by Glenn Francis (cropped).jpg","Gracias por tanto amor siempre. 🐰"],
  ["J. Cole","Rapper · Dreamville","hiphop",17000000,"HOTSPOTATL - 21 Savage & J.Cole Light Birthday Bash ATL 2023 On FIRE (xu6HKf40MX0 - 2m38s) (cropped).jpg","Patience is underrated."],
  ["Lil Nas X","Rapper · professional internet troll","hiphop",8000000,"Lil Nas X back stage at the MTV Video Music Awards 2019.jpg","my lawyer told me to stop posting. anyway"],
  ["Snoop Dogg","Rapper · Uncle Snoop","hiphop",23000000,"Snoop Dogg 2019 by Glenn Francis.jpg","Peace, love and positive vibes only, nephew."],
  ["Ice Spice","Rapper · Bronx","hiphop",2000000,"Ice Spice at Vetements SS26 (cropped).jpg","Grrah. Big week."],
  ["Zendaya","Actress · Euphoria · Dune","film",20000000,"Zendaya-byPhilipRomano.jpg","On set early. Ask me nothing until coffee."],
  ["Tom Holland","Actor · Spider-Man","film",4000000,"TomHolland-byPhilipRomano.jpg","I am not allowed to say anything. Please stop asking."],
  ["Timothée Chalamet","Actor · Dune · A Complete Unknown","film",2000000,"Timothée Chalamet-63541 (cropped).jpg","Grateful to work with people this good."],
  ["Margot Robbie","Actress · producer","film",1000000,"SYDNEY, AUSTRALIA - JANUARY 23 Margot Robbie arrives at the Australian Premiere of 'I, Tonya' on January 23, 2018 in Sydney, Australia (25980753838) (cropped).jpg","LuckyChap news coming. Big smiles."],
  ["Ryan Reynolds","Actor · Wrexham co-owner","film",21000000,"Deadpool 2 Japan Premiere Red Carpet Ryan Reynolds (cropped).jpg","Coffee, gin, football and a little bit of chaos."],
  ["Dwayne Johnson","Actor · producer · The Rock","film",15000000,"Dwayne Johnson-1809 (cropped).jpg","4am. Gym. Let’s get after it."],
  ["Jennifer Lopez","Actress · singer · J.Lo","film",45000000,"Jennifer Lopez at the 2025 Sundance Film Festival (cropped 3).jpg","Still Jenny from the block. Always."],
  ["Leonardo DiCaprio","Actor · climate advocate","film",19000000,"Leonardo DiCaprio - BFI Southbank 3 (crop).jpg","Our planet needs us now. Read up and act."],
  ["Scarlett Johansson","Actress","film",3000000,"Scarlett Johansson-8588.jpg","Back to set. Feels like home."],
  ["Florence Pugh","Actress · home cook","film",2000000,"Florence Pugh at the 2024 Toronto International Film Festival 13 (cropped 2 – color adjusted).jpg","Cooking for the whole crew tonight. Pray for me."],
  ["Pedro Pascal","Actor · the internet’s dad","film",3000000,"Pedro Pascal by Gage Skidmore.jpg","Hydrate. Moisturise. Call your mother."],
  ["Sydney Sweeney","Actress · producer","film",1000000,"Sydney Sweeney at the 2024 Toronto International Film Festival 04 (Cropped).jpg","Car restoration weekend. Grease on my hands, happy."],
  ["Keanu Reeves","Actor","film",3000000,"Keanu Reeves at TIFF 2025 02 (Cropped).jpg","Be excellent to each other."],
  ["Chris Hemsworth","Actor · Thor","film",5000000,"Chris Hemsworth - Crime 101.jpg","Ice bath at 6am. Never again. See you tomorrow."],
  ["Anya Taylor-Joy","Actress","film",2000000,"Anya Taylor-Joy at the 2025 Toronto International Film Festival. 07 (cropped).jpg","Some stories you just have to tell."],
  ["Jenna Ortega","Actress · Wednesday","film",3000000,"Jenna Ortega 2025 (4).png","Back in black for season two."],
  ["Austin Butler","Actor","film",1000000,"Austin Butler at the 2025 Cannes Film Festival 02.jpg","Learning something new for the next role. Wish me luck."],
  ["Emma Stone","Actress · producer","film",2000000,"Emma Stone at the 2025 Cannes Film Festival 04.jpg","Weird little movies forever."],
  ["Cristiano Ronaldo","Footballer · CR7","sport",112000000,"Cristiano Ronaldo Croatia v Portugal 2 July 2026-075 (cropped).jpg","Hard work, discipline, focus. Siuuu 🐐"],
  ["Lionel Messi","Footballer · Inter Miami","sport",40000000,"Leo Messi Argentina v Egypt 7 July 2026-1.jpg","Gracias a todos por el cariño. Vamos!"],
  ["Kylian Mbappé","Footballer · Real Madrid","sport",15000000,"Kylian Mbappe France v Senegal 16 June 2026-391 (cropped).jpg","Big game coming. Focus."],
  ["Erling Haaland","Footballer · Man City","sport",5000000,"Erling Haaland France v Norway 26 June 26-008.jpg","Ate, slept, scored. Repeat."],
  ["Neymar","Footballer · Brazil","sport",64000000,"Neymar Junior Brazil V Morocco 13 June 2026-40.jpg","Saudade do Brasil hoje."],
  ["Mohamed Salah","Footballer · Liverpool · Egypt","sport",19000000,"Mohamed Salah Argentina v Egypt 7 July 2026-163 (cropped).jpg","Grateful. Back to work tomorrow."],
  ["Jude Bellingham","Footballer · Real Madrid · England","sport",3000000,"Jude Bellingham England v Ghana 23 June 2026-061 (second cropped).jpg","Hey Jude is still undefeated."],
  ["Vinícius Júnior","Footballer · Real Madrid","sport",8000000,"Vinícius Júnior Brazil V Morocco 13 June 2026-207 (cropped).jpg","Dançar é viver. Vamos!"],
  ["Lamine Yamal","Footballer · Barcelona","sport",4000000,"Lamine Yamal Argentina v Spain 19 July 2026-214 (new cropped).jpg","Just a kid enjoying football."],
  ["LeBron James","Basketball · Lakers","sport",53000000,"LeBron James (51959977144) (cropped2).jpg","Family first. Always."],
  ["Stephen Curry","Basketball · Warriors","sport",17000000,"Stephen Curry Shooting (cropped) (cropped).jpg","Night night. 🏀"],
  ["Serena Williams","Tennis legend · investor","sport",10000000,"Serena Williams at 2013 US Open.jpg","Mom first, then everything else."],
  ["Lewis Hamilton","F1 driver · Ferrari","sport",8000000,"Lewis Hamilton 2022 São Paulo Grand Prix (52498120773) (cropped).jpg","Still I rise."],
  ["Max Verstappen","F1 driver · Red Bull","sport",4000000,"2024-08-25 Motorsport, Formel 1, Großer Preis der Niederlande 2024 STP 3973 by Stepro (portrait cropped).jpg","Sim racing all night, real racing this weekend."],
  ["Simone Biles","Gymnast · GOAT","sport",2000000,"Simone Biles National Team 2024.jpg","Mental health is health."],
  ["Usain Bolt","Fastest man ever","sport",5000000,"Usain Bolt Rio 100m final 2016k.jpg","Still faster than your excuses."],
  ["Novak Djokovic","Tennis · 24 Slams","sport",10000000,"Novak Djokovic Paris 2024 Olympic Games (cropped).jpg","Gratitude and hard work. Every day."],
  ["Carlos Alcaraz","Tennis · Spain","sport",2000000,"Carlos Alcaraz Roland Garros 2025 (cropped).jpg","Enjoying every match. Vamos!"],
  ["LISA","BLACKPINK · solo artist","kpop",3000000,"20240314 Lisa Manoban 07.png","LILIES, thank you for everything 💛"],
  ["JENNIE","BLACKPINK · solo artist","kpop",2000000,"Jennie 2026 GDA 1.jpg","Mantra on repeat today."],
  ["ROSÉ","BLACKPINK · solo artist","kpop",2000000,"Blackpink Rosé Rimowa 1.jpg","APT APT 🎹"],
  ["JISOO","BLACKPINK · actress","kpop",2000000,"Jisoo at Boyfriend on Demand press conference on 26022026 (12).png","Filming all day, happy all day."],
  ["Jung Kook","BTS · solo artist","kpop",3000000,"Jung Kook of BTS, February 12, 2026 (1).png","ARMY, I miss you."],
  ["Jimin","BTS · solo artist","kpop",3000000,"Jimin on the way to SBS Radio, 31 March 2023 (2).jpg","Thank you for waiting for me."],
  ["V","BTS · solo artist","kpop",3000000,"V at W Korea Breast Cancer Campaign, 15 October 2025.png","Jazz playlist and rain. Perfect day."],
  ["RM","BTS leader · solo artist","kpop",3000000,"RM at W Korea Love Your W, November 2023.jpg","Went to a museum again. Recommendations welcome."],
  ["Elon Musk","Tesla · SpaceX · X","tech",200000000,"Elon Musk (54816836217) (cropped 2) (b).jpg","Rocket launch tomorrow. Watch it live."],
  ["Mark Zuckerberg","Meta founder","tech",3000000,"Mark Zuckerberg (2025) (cropped).jpg","Big update coming for the AI glasses."],
  ["Jeff Bezos","Amazon founder · Blue Origin","tech",7000000,"Jeff Bezos at Amazon Spheres Grand Opening in Seattle - 2018 (39074799225) (cropped).jpg","Gradatim ferociter."],
  ["Bill Gates","Philanthropist · Microsoft co-founder","tech",65000000,"Bill Gates at the European Commission - 2025 - P067383-987995 (cropped).jpg","Just finished a great book. Review on my blog."],
  ["Sam Altman","CEO, OpenAI","tech",3000000,"Sam Altman speaking at TED (cropped).jpg","The next few years are going to be wild."],
  ["Jensen Huang","CEO, NVIDIA","tech",1000000,"Jensen Huang Stanford 2026-04-30 010 (cropped).jpg","The more you buy, the more you save."],
  ["Tim Cook","CEO, Apple","tech",15000000,"Tim Cook in New York City - 2026 (cropped).jpg","Proud of the team. More to come."],
  ["Oprah Winfrey","Media icon · book club","tech",42000000,"Pre Inaugural Reception (52639556983) (cropped).jpg","What I know for sure: gratitude changes everything."],
  ["Kim Kardashian","SKIMS · law student","tech",75000000,"President Trump Meets with Sentencing Commutation Recipients (49624188912) (cropped).jpg","Studying late again. Proud of myself."],
  ["Kylie Jenner","Kylie Cosmetics","tech",40000000,"Guests at the 2026 Met Gala 134 (Kylie Jenner).jpg","New shade drop tomorrow 💋"],
  ["MrBeast","YouTuber · Beast Philanthropy","creators",33000000,"MrBeast in 2026 (cropped 4).png","Giving away something insane in the next video."],
  ["Kai Cenat","Streamer · AMP","creators",6000000,"Kai Cenat 2023.jpg","Stream starting in 10. Y’all are not ready."],
  ["IShowSpeed","Streamer · Ronaldo fan","creators",3000000,"IShowSpeed at Chinatown (Portrait) 04.jpg","SIUUUUU live now"],
  ["Logan Paul","YouTuber · WWE · Prime","creators",27000000,"Logan Paul (48086619418).jpg","Prime drop tomorrow. Stay hydrated."],
  ["KSI","YouTuber · Sidemen","creators",13000000,"KSI in 2024 (2).png","Who’s watching the Sidemen video tonight?"],
  ["Addison Rae","Singer · creator","creators",3000000,"LanaWembley030725-16 (cropped 2).jpg","Diet Pepsi and pop music. That’s it."],
  ["Charli D'Amelio","Creator · dancer","creators",8000000,"Charli D'Amelio in Nov 2020 5.jpg","Dance practice was brutal today lol"],
  ["Khaby Lame","Creator","creators",5000000,"KhabyLame.jpg","Simple."],
  ["Amr Diab","Singer · The Plateau","arab",8000000,"Amr Diab With World Music Awards.jpg","ألبوم جديد قريب جدا ❤️"],
  ["Nancy Ajram","Singer · Lebanon","arab",13000000,"Nancy Ajram signing ceremony.jpg","بحبكم كتير، شكرا على كل الحب"],
  ["Elissa","Singer · Lebanon","arab",16000000,"Elissa - August 24, 2012 (2).jpg","ممتنة لكل حفلة ولكل واحد فيكن"],
  ["Haifa Wehbe","Singer · actress","arab",6000000,"Haifa Wehbe 2016 (cropped).jpg","لوك جديد، نفس الطاقة ✨"],
  ["Assala","Singer · Syria","arab",8000000,"أصالة نصري.jpg","صوتكم هو اللي بيكملني"],
  ["Mohamed Ramadan","Actor · singer · Egypt","arab",8000000,"محمد رمضان.jpg","نمبر وان. خليك فاكر."],
  ["Ahmed Helmy","Actor · comedian · Egypt","arab",11000000,"Ahmed Helmy in Sawiris 2018.jpg","الضحك أحسن علاج. لسه الكلام ده صح"],
  ["Wegz","Rapper · Egypt","arab",1000000,"Wegz 2023.jpg","ليالي إسكندرية. تراك جديد قريب"],
  ["Riyad Mahrez","Footballer · Algeria · Al Ahli","arab",3000000,"Mahrez 2021.jpg","ديما الجزائر 🇩🇿"],
  ["Achraf Hakimi","Footballer · PSG · Morocco","arab",2000000,"Achraf Hakimi Morocco v Norway 7 June 2026-16.jpg","ديما مغرب 🇲🇦"],
  ["Ramy Youssef","Comedian · actor · writer","arab",1000000,"Ramy Youssef Cropped.png","Writing jokes my mom won’t like."],
  ["Mohammed Assaf","Singer · Palestine","arab",2000000,"Mohamamd Assaf.jpg","غنيت الليلة من القلب"],
  ["Tamer Hosny","Singer · Actor · Songwriter 🇪🇬","arab",49700000,"Hosny Official.jpg","يا جماعة أنا عندي فكرة مجنونة للكليب الجديد ومحتاج رأيكم قبل ما أتحمس زيادة 😂❤️"],
  ["Sherine","Egyptian singer · شيرين عبد الوهاب","arab",12700000,"Shereen.jpg","طب أقولكم على حاجة؟ ساعات بغني الأغنية في البروفة بإحساس مختلف خالص وبحتار أختار أنهي نسخة ❤️"],
  ["Myriam Fares","Queen of Stage · Lebanese performer","arab",31900000,"Myriam Fares.png","كل ما اسمع إيقاع جديد بتخيّل المسرح والرقصة والألوان قبل ما تخلص الأغنية ✨"],
  ["Ramy Sabry","Singer · Composer · Egyptian pop","arab",14300000,"Ramy Sabry.jpg","عندي لحنين لنفس الكلام وكل واحد واخد الأغنية في حتة تانية خالص. تحبوا تسمعوا الاتنين؟ 🎹"],
  ["Hussain Al Jassmi","Emirati singer · حسين الجسمي 🇦🇪","arab",10500000,"Hussain Al Jassmi Profile Picture.jpg","يا مرحبا بمحبّين الفن والذوق، أجمل ما في الغنا يوم أسمع أصواتكم تكمل اللحن معاي 🤍"],
  ["Ahlam","Queen of Khaleeji music 👑","arab",14600000,"","جمهوري الغالي أبي منكم أغنية طربية ثقيلة أضيفها للوصلة الجاية، خلّوني أشوف ذوقكم 👑"],
  ["Mohamed Hamaki","Egyptian pop singer · Hamaki","arab",12600000,"Mohamed Hamaki 2.jpg","إيه رأيكم نعمل حفلة تختاروا إنتوا كل أغانيها؟ حتى ترتيب الأغاني هسيبهولكم 😎"],
  ["Najwa Karam","Sun of Lebanese Song ☀️","arab",14300000,"Najwa Karam.jpg","بس يبلّش صوت المجوز، بعرف إنّو السهرة رح تصير لبنانية عَ أصولها ☀️"],
  ["Kadim Al Sahir","Singer · Composer · قيصر الغناء العربي","arab",6000000,"Kathem Al Saher.jpg","أحياناً تكفيني كلمة واحدة حتى أسمع لحن القصيدة كاملاً. ما أجمل تلك اللحظة بين الورق والبيانو."],
  ["Fairuz","Lebanese singer · جارة القمر","arab",1770000,"Fairuz in btd concert 2001 (cropped).jpg","من شبّاك الصبح، بيمرق لحن قديم وبيترك عَ الطاولة شوية ضو."],
  ["Ahmed Saad","Egyptian singer · أحمد سعد 🔥","arab",7300000,"Ahmed Saad.png","أنا دخلت الاستوديو عشان أسجل أغنية هادية، لقيت نفسي برقص بعد خمس دقايق 😂🔥"],
  ["Balqees","Yemeni-Emirati singer · بلقيس","arab",15200000,"Balqees 2021.png","أستمتع وايد يوم أجرّب أغنّي بلهجة يديدة، كل لهجة تفتح لي باب مختلف في الموسيقى ✨"],
  ["Al Shami","Syrian singer-songwriter · الشامي","arab",7000000,"","الساعة متأخرة، السماعات ع راسي، وفي جملة غنائية كل شوي عم ترجعلي بشكل جديد 🖤"],
  ["Nassif Zeytoun","Syrian singer · ناصيف زيتون","arab",7300000,"ناصيف زيتون 01.jpg","شو حلو لما بلّش أغنية وبلاقيكن حافظين حتى التفاصيل الصغيرة اللي بين الكوبليهات ❤️"],
  ["Angham","Egyptian singer · صوت مصر","arab",6200000,"Anghamsinger.jpg","ممكن أغنّي نفس الجملة عشر مرات، وفي المرة الحادية عشرة ألاقي الإحساس اللي كنت بدوّر عليه."],
  ["Rashed Al-Majed","Saudi singer · سندباد الأغنية الخليجية","arab",4000000,"Rashed Al-Majed (cropped).jpg","بعض الأغاني مهما مرّ عليها وقت، أول ما يبدأ لحنها يرجع للمكان طعم الجلسات القديمة."],
  ["Majid Al Mohandis","Iraqi-Saudi singer · برنس الغناء العربي","arab",3600000,"Majid Al Muhandis (cropped).jpg","يا أهل الذوق، شكد حلو من يجتمع اللحن العراقي ويا الإيقاع الخليجي بأغنية وحدة 🤍"],
  ["Didine Canon 16","Algerian rapper · Didine Canon 16 🇩🇿","arab",8260000,"Didine Canon 16.jpg","راني فالستوديو نجرّب فلو جديد على بيت ثقيل، واش رايكم نسمّعلكم شوية؟ 🇩🇿🔥"],
  ["Rahma Riad","Iraqi singer · رحمة رياض 🤍","arab",9400000,"Rahma Riad, Souq Wagif Festival, Doha - Mar 28, 2019 (05).jpg","شكد أحب من أسمعكم تغنّون باللهجة العراقية حتى لو مو من العراق، أحلى جمهور إنتو 🤍"],
  ["Tamer Ashour","Egyptian singer · Composer 🎹","arab",4600000,"Tamer Ashor, Benchmark ksa - Jan 24, 2020.jpg","جربت أعمل لحن مبهج النهارده، البيانو كان عنده رأي تاني كالعادة 😂"],
  ["Abdul Majeed Abdullah","Saudi singer · أمير الطرب","arab",2900000,"Abdul Majid Abdullah.jpg","وش الأغنية اللي ودّكم تسمعونها كاملة من أول المقدمة لين آخر نغمة في الحفلة الجاية؟"],
  ["Ragheb Alama","Lebanese singer · Super Star","arab",5300000,"Ragheb Alama, Merit Park Hotel & Casino (01).jpg","بعد كل هالسنين، بعدني بتحمّس متل أوّل مرة بس إسمع الموسيقى قبل طلّتي عَ المسرح 😎"],
  ["Yara","Lebanese pop singer · يارا 🌸","arab",12200000,"","اليوم محتارة بين أغنية لبنانية خفيفة وأغنية خليجية هادية، شو حابّين تسمعوا بالأوّل؟ 🌸"],
  ["Saad Lamjarred","Moroccan pop · Music & dance 🇲🇦","arab",15900000,"Saad Lamjarred Star Academy 2015.jpg","واش واجدين لشي إيقاع مغربي يخليكم تنوضو ترقصو من أول ثانية؟ 🇲🇦🔥"],
  ["Fadel Chaker","Lebanese singer · فضل شاكر","arab",3350000,"Fadl Shaker.jpg","بحبّ الأغنية اللي بتوصل من أوّل جملة، حتى لو كان معها بس صوت عود خفيف."],
];

export const presets: Preset[] = [
  ["Pop Stars","The pop and hip-hop world: charts, tours, award shows, surprise collabs and very public feuds.","Top the global charts",25000,["pop","hiphop"],[["Maya Cole","Your best friend · since school","Proud of you. Don’t let the industry change you.",88],["Jade Rivers","Rival singer · same label","Some people chase trends. I set them.",18],["Pop Pulse","News · pop culture","BREAKING: label sources say a new artist is about to blow up.",36]]],
  ["Hollywood","Hollywood: castings, premieres, red carpets, press tours and who gets the next big role.","Win an Oscar",15000,["film"],[["Nina Park","Your agent · ruthless","Three auditions this week. Wear something memorable.",75],["Cole Hart","Rival actor · same roles","Funny how the newcomers always get the hype.",20],["Screen Scoop","News · entertainment","Casting rumours are flying for the summer blockbuster.",36]]],
  ["Football & Sports","Professional sport: transfers, derbies, finals, sponsors and the press around every match.","Win the Ballon d’Or",40000,["sport"],[["Leo Santos","Your teammate · best friend","Extra training at 7. You in?",85],["Marco Ruiz","Rival striker","Talk is cheap. See you on the pitch.",20],["Pitchside News","News · football","Transfer window: three clubs are watching a rising star.",36]]],
  ["K-pop","The K-pop scene: trainees, debuts, comebacks, fandoms, variety shows and agency politics.","Debut and win a music show",8000,["kpop","pop"],[["Ha-eun","Fellow trainee · roommate","Practice room at midnight again? I’ll bring snacks.",86],["Seo-jun","Rival trainee","Only one of us debuts this year.",22],["K-Wave Daily","News · K-pop","Agency insiders hint at a surprise debut lineup.",36]]],
  ["Tech & Creators","Silicon Valley and the creator economy: launches, funding rounds, AI hype, viral videos and billionaire beef.","Build a billion-dollar company",12000,["tech","creators"],[["Priya Rao","Your co-founder","Investor call moved to 9. Bring the new numbers.",84],["Ethan Cross","Rival founder","Copying our roadmap is not a strategy.",18],["Valley Wire","News · tech","Sources: a stealth startup is about to raise big.",36]]],
  ["Arab Stars","The Arab music and entertainment world: Cairo, Beirut, Dubai and Riyadh, concerts, Ramadan series and football.","Become the biggest star in the Arab world",30000,["arab"],[["Lina Haddad","Your best friend","فخورة فيك كتير ❤️",88],["Karim Nour","Rival singer","البعض يحب الضجة أكثر من الفن.",20],["Arab Pop News","News · entertainment","A new voice is trending across the region tonight.",36]]],
];

/** A second vetted Commons photo of each star for their story (never their avatar); stars without one use a scene from their field. */
export const starStory: Record<string, string> = {"Beyoncé":"Beyoncé Ave Maria.JPG","Rihanna":"Rihanna-DSC 3377- 3.24.2013 (8588359265).jpg","Ariana Grande":"Ariana Grande Eternal Sunshine Tour on Stage.jpg","Dua Lipa":"Dua Lipa-69803.jpg","The Weeknd":"The Weeknd Universal Studios Hollywood.jpg","Katy Perry":"Katy Perry - The Prismatic (Newark) 23.jpg","Shawn Mendes":"Shawn Mendes Live in Concert.jpg","Camila Cabello":"Camila Cabello Sundance 2024.jpg","Charli XCX":"Charli XCX at the 2025 Toronto International Film Festival. 02.jpg","Kendrick Lamar":"Kendrick Lamar 3 F.I.B. 2016.jpg","Nicki Minaj":"Nicki Minaj (55022755074).jpg","Doja Cat":"Doja Cat Planet Her Day Party 2.jpg","Post Malone":"Post Malone (28150758223).jpg","Megan Thee Stallion":"Megan Thee Stallion 2019 2.jpg","J. Cole":"COLE ZEKE WIKI.jpg","Ice Spice":"Ice Spice, 2024 2.jpg","Zendaya":"Zendaya 2012.jpg","Tom Holland":"Tom Holland Bali 2019 2.jpg","Leonardo DiCaprio":"Leonardo DiCaprio at the One Battle After Another's premiere in Mexico City.jpg","Scarlett Johansson":"Scarlett Ingrid Johansson.jpg","Florence Pugh":"Florence Pugh in 2019.jpg","Sydney Sweeney":"Sydney Sweeney 2019 by Glenn Francis.jpg","Chris Hemsworth":"Chris Hemsworth (48470840671).jpg","Anya Taylor-Joy":"Anya Taylor-Joy by Gage Skidmore.jpg","Jenna Ortega":"Jenna Ortega-63800.jpg","Austin Butler":"Austin Butler 2019 by Glenn Francis.jpg","Erling Haaland":"Erling Haaland 2023.jpg","Jude Bellingham":"25th Laureus World Sports Awards - Red Carpet - Jude Bellingham - 240422 190626-2.jpg","Lamine Yamal":"Lamine Yamal in 2025.jpg","Serena Williams":"Serena Williams July 2008.jpg","Max Verstappen":"Max Verstappen during Hungarian Formula 1 GP.jpg","Usain Bolt":"Usain Bolt 2011-09-04 001.jpg","Novak Djokovic":"Novak Djokovic Hopman Cup 2011.jpg","Carlos Alcaraz":"Carlos Alcaraz (cropped).jpg","JENNIE":"170514 Jennie Kim at YG x UNICEF Walking Festival 05.jpg","JISOO":"Jisoo at YG x UNICEF Walking Festival on May 14th, 2017 03.jpg","Jung Kook":"Jeon Jung-kook accepting the Order of Cultural Merit, 24 October 2018 03.jpg","Jimin":"Jimin on Melon Music Awards 2016.jpg","Mark Zuckerberg":"Mark Zuckerberg at the 37th G8 Summit in Deauville 018 v1.jpg","Bill Gates":"Bill Gates at Telluride Film Festival.jpg","Sam Altman":"“Sam Altman” by Village Global (Cropped).jpg","Jensen Huang":"Jensen Huang at NVIDIA GTC in Washington, DC. On 2 December 2026 3.jpg","Kai Cenat":"Kai Cenat July 2025.jpg","IShowSpeed":"IShowSpeed at Trifecta Somerset, Singapore.jpg","Logan Paul":"Logan Paul (48086787847).jpg","Charli D'Amelio":"Charli D'Amelio 2.jpg","Amr Diab":"Arash Mohseni, Amr Diab.jpg","Nancy Ajram":"Nancy Ajram.jpg","Haifa Wehbe":"Haifa Wehbe in Murex D’or 2011 (3).jpg","Ahmed Helmy":"Ahmed Helmy conf2018.jpg","Achraf Hakimi":"AdliHakimi.jpg","Ramy Youssef":"Ramy Youssef.jpg","Mohammed Assaf":"Mohammed assaf in nazareth 2014.JPG","Tamer Hosny":"Tamer Hosny's NYE Concert (2025) (2).png","Sherine":"شيرين.jpg","Ramy Sabry":"رامي صبري - مقابلة الفجر 2018.png","Hussain Al Jassmi":"Hussain al-Jassmi, Layali Al Qassim concert, Buraidah - Jan 15, 2020.jpg","Najwa Karam":"Najwa Karam, New Year's Eve (1).jpg","Kadim Al Sahir":"Kazem Main.jpg","Ahmed Saad":"Ahmed Saad 3.png","Nassif Zeytoun":"ناصيف زيتون 09.jpg","Angham":"Anghamwithfans.jpg","Majid Al Mohandis":"MAJID AL MOHANDIS concert at NAHDA stage.jpg","Rahma Riad":"Rahma Riad, Souq Wagif Festival, Doha - Mar 28, 2019 (03).jpg"};

/** Wide free-licence scenes for star covers, by field. */

/** Arab stars who post in Arabic, in their own dialect: their name in Arabic, then six lines about their public work and day. Ramy Youssef posts in English, so he is not here. */
export const starArabic: Record<string, [native: string, ...lines: string[]]> = {
  "Amr Diab": ["عمرو دياب", "بروفة طويلة النهارده، والفرقة في أحلى حالاتها 🎶", "الجمهور امبارح كان حاجة تانية. شكراً من قلبي", "تمرين الصبح الأول، وبعدين الاستوديو", "لحن جديد مش راضي يسيبني من امبارح", "مستنيكم في الحفلة الجاية ❤️", "البحر والهدوء وشوية موسيقى. يوم مثالي"],
  "Nancy Ajram": ["نانسي عجرم", "صباح الخير ☀️ يوم حلو للتسجيل", "شكراً على الحب يلي وصلني بالحفلة، ما في أحلى منكن", "بروفات الحفلة الجاية بلّشت 💃", "قعدة عيلة وغنية جديدة عم تنسمع بالسيارة", "لبست الفستان وجاهزة للمسرح", "كل كلمة منكن بتفرّحني، بحبكن"],
  "Elissa": ["إليسا", "بالاستوديو لساعة متأخرة، الصوت هيك بيطلع أصدق", "بروفة اليوم كانت طويلة بس بتستاهل", "قهوة الصبح وكتاب حلو قبل الشغل", "شو بحب لما بتغنّوا معي كل كلمة", "سفر جديد وحفلة جديدة، ناطرتكن ✈️", "الموسيقى بتشفي، هيدا يلي بعرفو"],
  "Haifa Wehbe": ["هيفاء وهبي", "يوم تصوير طويل بس الأجواء كانت حلوة", "جلسة تصوير اليوم، ناطرين الصور؟", "بروفة رقص قبل الحفلة 💃", "شكراً لكل حدا بعتلي رسالة حلوة", "استراحة صغيرة بين التصوير والسفر", "المسرح بيتي التاني"],
  "Assala": ["أصالة", "بروفة الليلة مع الفرقة، صوتي مشتاق للمسرح", "شكراً لكل حدا حضر الحفلة، كنتوا رائعين", "قهوة وعود وشوية دندنة", "عم سجّل أغنية جديدة، قريباً بتسمعوها", "ولادي أحلى جمهور عندي", "كل حفلة بتحسسني إنها الأولى"],
  "Mohamed Ramadan": ["محمد رمضان", "يوم تصوير طويل في اللوكيشن 🎬", "التمرين قبل أي حاجة", "الكليب الجديد قرب ينزل، جاهزين؟", "شكراً لجمهوري الحبيب في كل مكان", "رايح الحفلة دلوقتي، استعدوا", "شغل وتعب ونجاح. ده المبدأ"],
  "Ahmed Helmy": ["أحمد حلمي", "قريت سيناريو النهارده ضحكني جداً", "يوم تصوير طويل والفريق كله عسل", "قعدة هادية مع العيلة بعد التصوير", "شكراً على كل الرسايل الحلوة", "بنحضّر لحاجة جديدة، استنوا 😄", "أحلى حاجة إن الناس تضحك من قلبها"],
  "Wegz": ["ويجز", "في الاستوديو لحد الفجر 🎧", "إسكندرية دايماً في القلب", "الحفلة امبارح كانت نار، شكراً", "بكتب على بيت جديد مش راضي يخلص", "راحة يوم وبعدين نرجع للشغل", "الجمهور هو اللي بيعمل الحفلة"],
  "Riyad Mahrez": ["رياض محرز", "تمرين الصبح مع الفريق 💪", "فوز مهم الليلة، شكراً للجماهير", "يوم استشفاء، الراحة جزء من الشغل", "التركيز على الماتش الجاي", "الأجواء في جدة رائعة", "عائلتي هي قوتي"],
  "Achraf Hakimi": ["أشرف حكيمي", "تمرين قوي اليوم 💪", "ماتش كبير الليلة، يلا", "شكراً على الدعم ديما", "نهار راحة مع العائلة", "خدمة وصبر. هادي هي الطريقة", "الأسود ديما مع بعض 🦁"],
  "Mohammed Assaf": ["محمد عساف", "بروفة الحفلة الليلة، يا رب تنبسطوا", "شكراً لكل حدا غنّى معي", "سفر جديد وحفلة جديدة ✈️", "عم سجّل أغنية جديدة", "صباح الخير، قهوة ودندنة", "المسرح والجمهور، أحلى إحساس"],
  "Tamer Hosny": ["تامر حسني","مين حافظ الأغاني القديمة أكتر مني؟ 😂","الاستوديو ده بيخليني أنسى الساعة كام","بصوا الحركة دي تنفع في الكليب؟","أحلى حاجة لما تلاقوا نفسكم بتغنوا مكاني ❤️","النهارده بروفة فيها شوية شقاوة","اختاروا معايا أغنية نبدأ بيها الحفلة"],
  "Sherine": ["شيرين عبد الوهاب","أنا عايزة أسمع صوتكم في الحتة دي","الكوبليه ده محتاج يتغنى على رواقة","قهوة ومزيكا قديمة وأحلى صباح","هو أنا بس اللي بحب صوت الكمان كده؟","خدوا الحتة دي من غير موسيقى خالص","ضحكتوني بتعليقاتكم على البروفة 😂"],
  "Myriam Fares": ["ميريام فارس","اليوم عم نجرّب رقصة فيها كتير تفاصيل","شو رأيكن بهالفستان تحت ضو المسرح؟","الشعر الكيرلي جاهز للاستعراض 💃","هيدي الحركة أخدت منّي عشرين محاولة","خلّينا نخلط الدبكة بشي جديد","من الكواليس لعندكن بكل هالطاقة ✨"],
  "Ramy Sabry": ["رامي صبري","الفكرة دي بدأت بنغمتين على البيانو","سامعين الجيتار اللي في الخلفية؟","بجرب توزيع أسرع شوية للمذهب","أنهي أغنية بتحطوها في أول البلاي ليست؟","مشوار طويل وأغاني الألبوم في العربية","آخر تعديل في الميكس وبعدين نسمعها سوا"],
  "Hussain Al Jassmi": ["حسين الجسمي","صباحكم نغم وابتسامة من الإمارات","فنجان قهوة إماراتية وله نكهة غير","شو تقولون نرد نغنّيها بالعود؟","هالمنظر من فوق المسرح يسوى وايد","كل مدينة لها إيقاعها الخاص","تسلمون على هالاستقبال الطيّب يا أهل الذوق"],
  "Ahlam": ["أحلام الشامسي","هالليلة المزاج طرب خليجي أصيل","تستاهلون وصلة كاملة من القديم 👑","شوفوا فخامة التطريز عن قرب","أبي الإيقاع يدخل عقب الموال بالضبط","الصف الأول مستعد للطرب ولا بعد؟","يا زين المسرح يوم يتزيّن بحضوركم"],
  "Mohamed Hamaki": ["محمد حماقي","المسرح فاضي دلوقتي، استنوا بعد شوية","مين بيحب النسخ الأكوستيك هنا؟","الصيف بالنسبة لي لازم يبقى ليه أغنية","جربنا بداية مختلفة للحفلة النهارده","الصوت واصل لآخر صف كده؟","لقطة من فوق قبل ما النور يطفي 🎤"],
  "Najwa Karam": ["نجوى كرم","بدّي شوف صف الدبكة من أوّل الساحة لآخرها","لهجة الجبل إلها رنّة بالغنا","هالموال رح خلّيه مفاجأة للسهرة","يا صباح الشمس عَ كل يلّي عم يسمعونا","من زحلة جايي هالنسيم الحلو","هيدي الطبقة العالية بدها تصفيقكن"],
  "Kadim Al Sahir": ["كاظم الساهر","مساء القصائد التي تنتظر ألحانها","للعود العراقي حكاية مع كل مقام","أحبّ أن أترك للصمت مكاناً بين النغمات","هذه النوتة الصغيرة غيّرت مسار اللحن","ما أروع بغداد حين تسكن الموسيقى","أيّ قصيدة تتمنّون سماعها مع الأوركسترا؟"],
  "Fairuz": ["فيروز","صوت الشتي عَ قرميد الضيعة","بعدا الأسطوانة بتدور عَ مهلها","فنجان صغير وصبح واسع","عالطريق بين الصنوبر، في نغمة","ستارة المسرح بتخبّي حكايات كتيرة","بيروت من بعيد، وموسيقى خفيفة"],
  "Ahmed Saad": ["أحمد سعد","حد يفهمني الرقصة دي طلعت مني إزاي 😂","الطبلة دي لوحدها تعمل حفلة","يلا كله يصفق معايا على الواحدة","البدلة دي جامدة ولا أزوّد الألوان؟","اسمعوا القرار ده بس يا جماعة","الكواليس عندنا مهرجان لوحدها 🔥"],
  "Balqees": ["بلقيس فتحي","اليوم نجرّب إيقاع يمني بلمسة عصرية","أي لون يناسب هالمسرح أكثر؟","هذي الزخرفة الصوتية أحبها من زمان","جولة صغيرة بين أزياء الكليب","قهوتي جاهزة ودفتر الأفكار مفتوح","منو يميّز اللهجة من أول كلمة؟"],
  "Al Shami": ["الشامي","هاد الديمو مسجّله ع الموبايل","جربوا تسمعوها بالليل بسماعات","لسّا ما لقيت اسم بيشبه هاللحن","مين بدّو يسمع أول عشر ثواني؟","ضو خفيف وصدى صوت وبس","كتبت آخر سطر قبل ما يطلع الصبح"],
  "Nassif Zeytoun": ["ناصيف زيتون","اليوم في شوية دبكة حورانية","مين بيقدر يطوّل بهالنغمة معي؟","هيك بتكون القعدة الحلوة مع العود","من الطيارة للبروفة دغري","هالمقطع كل مرة بتغنّوه بطريقة أحلى","شو رأيكن بسهرة كلها أغاني سريعة؟"],
  "Angham": ["أنغام","تفصيلة صغيرة في الوتريات فرقت كتير","بحب أسمع المقدمة كاملة قبل ما أغنّي","النهارده اخترت أغنية من أرشيفي القديم","اللون الأسود دايمًا له هيبة على المسرح","نفس الكلمة بإحساسين مختلفين تمامًا","مساء هادي يليق بصوت البيانو"],
  "Rashed Al-Majed": ["راشد الماجد","وش أكثر أغنية تبونها بجلسة عود؟","هذي من التسجيلات اللي لها طابع خاص","على البحر يصير للحن مزاج ثاني","يا هلا بأهل الشرقية وذوقهم","نرجع شوي لأجواء التسعينات؟","جلسة مسائية وإيقاع سامري"],
  "Majid Al Mohandis": ["ماجد المهندس","نغمة من بغداد أهديها لمسامعكم","هالوصلة اخترتها على ذوقكم الراقي","البيانو اليوم ماخذ مساحة أكبر باللحن","شرايكم بلون الإضاءة الذهبية؟","لحظة هدوء قبل افتتاح الستار","أجمل ختام يوم أسمع تصفيقكم"],
  "Didine Canon 16": ["ديدين كانون 16","هاد الكوبلي كتبتو في عشر دقايق","ديرو الكاسك وركّزو مع الفلو","الجزاير عندها السون تاعها 🔥","نخلي الريفران ولا نزيد فيرس؟","لقطة من التورناج تاع اليوم","البيت هذا راه داير حالة فالستوديو"],
  "Rahma Riad": ["رحمة رياض","ها شنو تختارون، موال لو أغنية سريعة؟","هاي اللقطة من تحضيرات المسرح","طعم الكليجة العراقية ما يتكرر","عندي مقطع صغير أريد أسمع رأيكم بيه","شوفوا شلون تغيّر اللوك بالإضاءة","هوساتكم بالحفلة بعدها بأذني 😍"],
  "Tamer Ashour": ["تامر عاشور","أهو المرة دي التوزيع سريع فعلًا","ثلاث نغمات ولسه بندوّر على الرابعة","الكوبليه التاني محتاج مساحة أكتر","مين سمع الأغنية عشر مرات ورا بعض؟","بنعمل نسخة بيانو لوحده للتجربة","واضح إن السلم الصغير كسب تاني 😂"],
  "Abdul Majeed Abdullah": ["عبد المجيد عبد الله","هذي من الأغاني اللي أستمتع بغناها مباشر","مساء الخير من بين النوتات والألحان","للجلسات الحجازية نكهة ما تتغيّر","وش رايكم نطوّل المقدمة شوي؟","اليوم رجعت أسمع تسجيل عمره سنين","يا زين تناغم أصواتكم مع الفرقة"],
  "Ragheb Alama": ["راغب علامة","صباح البحر والشمس من لبنان","مين بعدو حافظ رقصات الكليبات القديمة؟","النظارات جاهزة، ناقصنا شوية شمس","عم نختار أغاني للسهرات الصيفية","هيدي صورة من أحلى زاوية بالمسرح","بدنا نخلّي السهرة كلّها غنا ورقص"],
  "Yara": ["يارا","صباح الورد مع أوّل رشفة قهوة 🌷","هاللون الزهري مناسب للتصوير؟","عم جرّب أغنّي المقطع بصوت أوطى","مشوار صغير بين البروفة والتسجيل","شو أكتر أغنية بتسمعوها بطريق السفر؟","ختمنا النهار بلحن خفيف وابتسامة"],
  "Saad Lamjarred": ["سعد لمجرد","شكون يقدر يعاود هاد الخطوة؟ 🕺","هاد الإيقاع فيه واحد الطاقة زوينة بزاف","أتاي بالنعناع قبل ما نبداو التصوير","عجباتكم هاد الألوان ديال الكليب؟","كنقلب على قافية بالدارجة تجي خفيفة","زيدو شوية فالصوت وسمعو الباص 🔥"],
  "Fadel Chaker": ["فضل شاكر","هالمقدمة الموسيقية بتاخدني لمحل بعيد","عم بسمع التسجيل الأوّل للأغنية","أوقات البساطة بتعطي اللحن مساحة","أي مقطع بتحبّوا تسمعوه بصوت مجرّد؟","مساء النغم الهادي لكل المستمعين","هيدي آخر جملة سجّلتها اليوم"],
};

/** Arabic lines for a star who posts in Arabic, or undefined. */
export const arabicLines = (name: unknown) => starArabic[String(name)]?.slice(1);

/** A star from a region file (packages/core/src/stars): the Celeb fields, then a story photo (or ""), the language they post in, their name in Arabic (or "") and six lines of their own. */
export type StarRow = [...Celeb, storyPhoto: string, lang: string, native: string, lines: string[]];

/** Six lines of their own for stars who post in English (regional stars); Arabic speakers keep theirs in starArabic. */
export const starLines: Record<string, string[]> = {};
/** A star's own lines for posts and stories, in the language they post in, or undefined. */
export const ownLines = (name: unknown) => arabicLines(name) || starLines[String(name)];

/** Appends stars after the built-in ones, so existing indices, saves and /star/:i links never move. Names already present are skipped. */
export function addStars(rows: StarRow[], region?: Region) {
  const have = new Set(celebs.map((c) => c[0]));
  for (const [n, bio, g, followers, photo, first, story, lang, native, lines] of rows) {
    if (have.has(n)) continue;
    have.add(n);
    celebs.push([n, bio, g, followers, photo, first]);
    if (region) starRegion[n] = region;
    if (story) starStory[n] = story;
    if (lang === 'ar') starArabic[n] = [native, ...lines];
    else if (lines.length) starLines[n] = lines;
  }
}

export type Region = 'usa' | 'canada' | 'latam' | 'europe' | 'mena' | 'africa' | 'japan_korea' | 'south_asia' | 'greater_china' | 'sea_oceania';
export const regions: Record<Region, string> = {
  usa: 'USA', canada: 'Canada', latam: 'Latin America', europe: 'Europe', mena: 'Middle East & North Africa', africa: 'Africa',
  japan_korea: 'Japan & Korea', south_asia: 'South Asia', greater_china: 'Greater China', sea_oceania: 'Southeast Asia & Oceania',
};
/** Where each regional star comes from, filled by addStars. Built-in stars use regionOf below. */
export const starRegion: Record<string, Region> = {};
const builtinRegion: Record<string, Region> = Object.fromEntries(
  ([
    ['canada', 'Justin Bieber|The Weeknd|Shawn Mendes|Drake|Ryan Reynolds|Keanu Reeves'],
    ['latam', 'Camila Cabello|Bad Bunny|Neymar|Vinícius Júnior|Lionel Messi|Rihanna|Usain Bolt'],
    ['europe', 'Dua Lipa|Ed Sheeran|Harry Styles|Charli XCX|Tom Holland|Florence Pugh|Anya Taylor-Joy|Cristiano Ronaldo|Kylian Mbappé|Erling Haaland|Jude Bellingham|Lamine Yamal|Lewis Hamilton|Max Verstappen|Novak Djokovic|Carlos Alcaraz|KSI|Khaby Lame'],
    ['sea_oceania', 'Margot Robbie|Chris Hemsworth|LISA'],
    ['mena', 'Mohamed Salah'],
  ] as [Region, string][]).flatMap(([r, names]) => names.split('|').map((n) => [n, r])),
);
/** A star's region: regional stars from their file, built-in stars from the list above, K-pop in Japan & Korea, Arab stars in MENA, the rest in the USA. */
export const regionOf = (c: Celeb): Region =>
  starRegion[c[0]] || builtinRegion[c[0]] || (c[2] === 'kpop' ? 'japan_korea' : c[2] === 'arab' ? 'mena' : 'usa');
