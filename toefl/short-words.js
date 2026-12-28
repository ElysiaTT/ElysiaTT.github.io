'use strict';
// One answer spelling per entry. Example indices stay stable across reloads.
const ShortWords=(()=>{
 const rows=[
  ["be", "biː", "v. 是；处于；被", "情态动词后接原形，be 后可接形容词或过去分词。", "The samples must ~ kept dry.", "One possible cause could ~ a change in water temperature.", "All visitors should ~ aware of the new rules.", "The results will ~ published next month.", "Each label needs to ~ clearly visible.", "The gate may ~ closed during storms.", "The two groups seem to ~ equally productive.", "These shells can ~ found along the coast."],
  ["by", "baɪ", "prep. 由；通过；不迟于", "被动句里 by 引出动作的执行者，也可表示方式、期限或变化幅度。", "The pollen was carried ~ the wind.", "Researchers tracked the birds ~ attaching small transmitters.", "Please return the equipment ~ noon tomorrow.", "The average temperature rose ~ two degrees.", "The glass panels were made ~ local artists.", "The seeds are often dispersed ~ ants.", "Plants lose water ~ releasing vapor through their leaves.", "All applications must arrive ~ Friday."],
  ["and", "ænd", "conj. 和；并且", "连接语法地位相同的成分。先看两边是否并列。", "Both heat ~ moisture affect the rate of decay.", "The team collected samples ~ stored them in glass jars.", "The trail runs between the lake ~ the old mill.", "Sleep supports learning ~ memory.", "The students measured the length ~ width of each leaf.", "The solution is cheap ~ easy to prepare.", "The device records both light ~ sound.", "These birds both build nests ~ raise their young here."],
  ["are", "ɑːr", "v. 是；正在；被", "现在时里，复数主语或 you 可搭配 are。看句子是不是缺谓语。", "Both heat and moisture ~ necessary for germination.", "The only two exits ~ located near the stage.", "There ~ several ways to estimate the age of a tree.", "The birds in the photograph ~ feeding their young.", "You ~ welcome to join the discussion.", "These findings ~ consistent with the earlier study.", "The main sources of noise ~ traffic and construction.", "New samples ~ being examined in the lab."],
  ["all", "ɔːl", "det. 所有；全部", "指整个集合，常见 all of 和 nearly all。", "Nearly ~ of the water evaporated overnight.", "The alarm rang, and ~ three students left the lab together.", "Almost ~ known species in this group live in water.", "The grant covers ~ of the costs, leaving nothing for us to pay."],
  ["any", "ˈeni", "det. 任何；一些", "在否定句里常指连一个都没有，肯定句里也可表示任选。", "The team did not find ~ evidence of damage.", "Visitors may choose ~ one of the four routes.", "The sensor works without ~ external power supply.", "Do you have ~ questions about the assignment?"],
  ["in", "ɪn", "prep. 在……里；在……期间", "多表示范围、内部、年份或月份。", "The samples were stored ~ a sealed container.", "The first survey began ~ 1998.", "This plant grows well ~ sandy soil.", "The results are shown ~ Table 2.", "The gallery first opened ~ September."],
  ["is", "ɪz", "v. 是；正在；被", "第三人称单数作主语，句子缺现在时谓语。", "The main entrance ~ currently closed.", "Each of these units ~ designed for outdoor use.", "The average depth of the pools ~ about two meters.", "There ~ only one copy left.", "The amount of rainfall ~ increasing each year."],
  ["it", "ɪt", "pron. 它；形式主语", "指代单个事物，也用于 it takes 和 it is ... to ...。", "The lid was loose, so Mia tightened ~ before leaving.", "The lake is shallow enough for ~ to freeze in winter.", "The device works even when ~ is wet.", "The researchers found ~ difficult to locate the nest.", "The camera is small, but ~ takes sharp pictures."],
  ["if", "ɪf", "conj. 如果；是否", "后接带主语和谓语的从句，引出条件或是否。", "The picnic will be canceled ~ it rains tomorrow.", "Please check ~ the door is locked before leaving.", "Plants may die ~ their roots receive no oxygen.", "Even ~ the sky clears, the trip will start late.", "The alarm sounds only ~ both doors are open."],
  ["an", "æn", "art. 一个", "用在以元音音素开头的单数可数名词前，注意 hour 和 honest。", "The team developed ~ inexpensive sensor.", "The walk takes about ~ hour.", "Each volunteer received ~ email.", "The results revealed ~ unexpected pattern."],
  ["as", "æz", "prep./conj. 作为；像；随着", "注意 as ... as、serve as 和 such as 这些结构。", "The lake serves ~ a source of drinking water.", "This wire is twice ~ long as the other one.", "Some metals, such ~ copper, conduct heat well.", "The leaves change color ~ the days grow shorter."],
  ["at", "æt", "prep. 在某处或某一时刻", "常接具体时刻、位置点、速度或比例。", "The last bus leaves ~ midnight.", "Meet the guide ~ the main entrance.", "The two groups grew ~ different rates.", "The lecture starts ~ nine tomorrow morning."],
  ["am", "æm", "v. 是；正在", "I 作主语时使用的 be 动词现在式。", "I ~ writing to request an extension.", "I ~ a first-year student in your class.", "I ~ interested in joining the field trip.", "I ~ not sure which form to use."],
  ["of", "əv", "prep. ……的；属于", "连接名词，常表示所属、部分或数量。", "The surface ~ the lake was completely still.", "A large number ~ birds gathered near the shore.", "The weight ~ each sample was recorded.", "The team measured the amount ~ water lost.", "One ~ the oldest trees stands near the gate."],
  ["on", "ɑːn", "prep. 在……上；关于", "常接具体日期、星期、表面，也用于 depend on。", "The next meeting is ~ Tuesday.", "The final cost depends ~ the number of participants.", "A label was stuck ~ the outside of each box.", "The course focuses ~ coastal ecosystems.", "The report appeared ~ the front page."],
  ["or", "ɔːr", "conj. 或者；否则", "表示选择，常与 either、whether 搭配。", "Choose either the red wire ~ the blue one.", "Do you prefer tea ~ coffee?", "The sensor can be powered by batteries ~ by sunlight.", "We do not know whether the change is temporary ~ permanent.", "Leave now, ~ you will miss the bus."],
  ["to", "tuː", "prep./不定式标记 到；去做", "可接目的地或动词原形，常见 from ... to ...。", "The plants were moved from the lab ~ the garden.", "The team hopes ~ repeat the study next year.", "The path leads ~ the river.", "Please remember ~ bring a pencil."],
  ["do", "duː", "v./aux. 做；助动词", "一般现在时否定和疑问句中，复数主语常配 do。", "These birds ~ not migrate in winter.", "How ~ plants obtain nitrogen?", "What ~ the two graphs have in common?", "Please ~ the exercise on page six."],
  ["go", "ɡoʊ", "v. 去；变得", "表示移动或状态变化，情态动词后用原形。", "Where do the birds ~ in winter?", "Visitors must ~ through the main gate.", "Without refrigeration, the milk may ~ bad."],
  ["up", "ʌp", "adv./prep. 向上；起来", "注意 pick up、set up、make up 等动词短语。", "Please pick ~ your badge at the front desk.", "The team set ~ a camera near the nest.", "Small insects make ~ most of the bird's diet.", "The children looked ~ at the clouds above them."],
  ["us", "ʌs", "pron. 我们（宾格）", "动词或介词后指我们，用宾格 us。", "The guide asked ~ to stay together.", "These fossils tell ~ about the ancient climate.", "Our instructor gave ~ a map of the island."],
  ["me", "miː", "pron. 我（宾格）", "作动词或介词的宾语，后面不直接修饰名词。", "Could you send ~ the updated schedule?", "My tutor asked ~ to rewrite the introduction.", "Please save a seat for ~ near the front."],
  ["my", "maɪ", "det. 我的", "放在名词或名词短语前表示所属。", "I left ~ notebook in the library.", "I need to change ~ appointment.", "I showed the guide ~ student ID."],
  ["he", "hiː", "pron. 他", "指代男性，作句子的主语，后面跟谓语。", "Leo said ~ would bring the maps.", "When Daniel arrived, ~ went directly to the lab.", "Dr. Lee explained why ~ had conducted the survey himself."],
  ["we", "wiː", "pron. 我们", "说话人和同伴一起作主语。", "My partner and I agreed that ~ should repeat the test.", "After collecting the samples, ~ returned to our lab.", "My classmates and I know how much work ~ have left."],
  ["so", "soʊ", "conj./adv. 所以；如此", "可以引出结果，或用于 so ... that ...。", "The road was closed, ~ the bus took a different route.", "The water was ~ clear that we could see the bottom.", "The team arrived early ~ that everyone could practice."],
  ["no", "noʊ", "det. 没有；无", "直接修饰名词，表示数量为零。", "The room has ~ windows at all.", "There is ~ evidence to support this claim.", "The notice says that ~ food is allowed inside."],
  ["the", "ðə", "art. 这；该", "指双方已知、上文提过或被限定的事物，最高级前也常用。", "This is ~ largest lake in the region.", "A bird flew in. Seconds later, ~ bird landed on a branch.", "The lab is on ~ second floor.", "Please turn to ~ last page of your booklet."],
  ["too", "tuː", "adv. 太；也", "too + 形容词 + to 表示太……以至于不能。句末也可表示也。", "The box was ~ heavy to lift.", "The sample was ~ small to yield reliable results.", "I signed up for the tour, and Maya did ~.", "The room is ~ dark for photography."],
  ["two", "tuː", "num. 二", "后面常接复数名词，也可与 between、both 等线索搭配。", "A pair of wings consists of ~ wings.", "Three minus one equals ~.", "A bicycle normally has ~ wheels.", "The meeting ran from one to three, a total of ~ hours."],
  ["ten", "ten", "num. 十", "根据单位换算或数量关系判断具体数字。", "A decade is a period of ~ years.", "A century contains ~ decades.", "Half of twenty is ~."],
  ["top", "tɑːp", "n. 顶端；最高处", "常见 at the top of 和 from top to bottom。", "The title appears at the ~ of the page.", "We inspected the tower from ~ to bottom.", "Snow covered the ~ of the mountain."],
  ["has", "hæz", "aux./v. 有；已经", "现在时的第三人称单数形式，后接过去分词可构成现在完成时。", "Since 2010, the city ~ grown rapidly.", "Each of these birds currently ~ a tracking device.", "So far, only one group ~ completed both trials.", "The school currently ~ three laboratories."],
  ["had", "hæd", "aux./v. 曾有；已经", "过去的动作之前已经发生的事，常用 had 加过去分词。", "By the time we arrived, the lecture ~ already ended.", "Before the dam was built, the river ~ flooded twice.", "The train ~ left by the time the students reached the station.", "When the exam began, I realized I ~ forgotten my pen."],
  ["his", "hɪz", "det./pron. 他的", "男性的物品，his 后可接名词，也可单独作代词。", "Leo put ~ notebook in his backpack.", "The professor told us about ~ childhood when he lived in Peru.", "Daniel said the blue bicycle was ~."],
  ["her", "hɜːr", "det./pron. 她的；她（宾格）", "女性的物品可用 her 加名词，her 也能作宾语。", "Maya finished ~ paper early and submitted it herself.", "The director thanked Anna for ~ help.", "Lena brought a photo of herself with ~ parents."],
  ["him", "hɪm", "pron. 他（宾格）", "指代男性，动词或介词后面需要宾格。", "Leo missed class, so I sent ~ my notes.", "Daniel said the package was for ~ alone.", "The boy smiled when the guide handed ~ a ticket."],
  ["how", "haʊ", "adv. 如何；多么", "引出方式或程度，常接 many、much、long、far。", "The team measured ~ much water had evaporated.", "Do you know ~ many birds live here?", "The diagram shows ~ the machine works.", "The researchers calculated ~ far each seed traveled."],
  ["who", "huː", "pron. 谁；……的人", "先行词是人，关系从句里缺主语时常用 who。", "The student ~ designed the poster won a prize.", "People ~ work at night often sleep during the day.", "Do you know ~ wrote this letter?", "The scientist ~ led the study will speak tomorrow."],
  ["why", "waɪ", "adv. 为什么", "问原因，常见 the reason why。", "Nobody knows ~ the lake dried up so suddenly.", "The report explains ~ the experiment failed.", "That is the reason ~ we delayed the trip.", "The lack of light may explain ~ these plants grow slowly."],
  ["was", "wʌz", "v. 曾是；当时在；被", "过去时的单数形式，后面可接过去分词构成被动。", "The first bridge ~ built in 1890.", "The lecture ~ canceled yesterday because of snow.", "When the lights went out, the room ~ completely dark.", "The water in both tanks ~ cold when we arrived."],
  ["way", "weɪ", "n. 方式；道路", "常见 a way to do、a way of doing、on the way。", "The team found a new ~ to measure rainfall.", "We passed a lake on the ~ to the station.", "Recycling is one ~ of reducing waste."],
  ["win", "wɪn", "v. 赢得", "不定式、情态动词后用原形 win。", "Both teams hope to ~ the final match.", "Only one student can ~ the first prize.", "The runners trained hard to ~ the race."],
  ["won", "wʌn", "v. 赢得（过去式）", "表示过去已经获胜，或与 have、has 连用。", "Last year our team ~ the regional title.", "The school has ~ this prize twice.", "She ~ the race yesterday by one second."],
  ["for", "fɔːr", "prep. 为；持续", "常接一段时间、受益者或用途。", "The experiment continued ~ three weeks.", "These seats are reserved ~ visitors.", "The birds search ~ food at dawn.", "This tool is used ~ measuring distance."],
  ["few", "fjuː", "det. 很少；几个", "接可数名词复数。a few 表示有几个，very few 表示很少。", "Very ~ plants survive in this desert.", "We need a ~ more minutes to finish.", "Only a ~ of the samples were damaged.", "So ~ people registered that the class was canceled."],
  ["far", "fɑːr", "adv. 远；到目前为止", "常见 how far、so far、far from。", "How ~ is the lake from campus?", "So ~, no errors have been detected.", "The nearest store is ~ from the village."],
  ["fit", "fɪt", "v. 装得下；合适", "注意 fit into 表示能装进某个空间。", "The camera is small enough to ~ in a pocket.", "Only six people can ~ inside the tent.", "The pieces were designed to ~ together."],
  ["not", "nɑːt", "adv. 不", "放在助动词或 be 动词后否定动词，常见 not only。", "These results do ~ support the original claim.", "The doors will ~ open until eight.", "The method is ~ only cheap but also reliable.", "The sample was ~ large enough to test."],
  ["now", "naʊ", "adv. 现在", "常用过去与现在的对比来定位时间。", "The site was once a farm but is ~ a public park.", "Until ~, nobody has found a better method.", "The center opened last year and is ~ fully operational."],
  ["nor", "nɔːr", "conj. 也不", "与 neither 搭配，连接两个否定的并列成分。", "Neither heat ~ light reached the cave floor.", "The answer was neither simple ~ obvious.", "Neither the students ~ the instructor knew the result."],
  ["new", "nuː", "adj. 新的", "描述刚出现的或用来替换旧事物的东西。", "The museum replaced its old signs with brand ~ ones.", "A brand ~ telescope arrived this morning.", "The team needed a ~ approach after the old one failed."],
  ["one", "wʌn", "num./pron. 一；一个", "one of 后接复数，也可代替前文提到的单数名词。", "Only ~ of the ten eggs failed to hatch.", "Each student may borrow just ~ book at a time.", "This pen is broken. May I have another ~?", "The clock struck ~ at the start of the afternoon."],
  ["our", "aʊr", "det. 我们的", "后接名词，说话者与同伴共同拥有。", "We submitted ~ report together.", "We asked ~ instructor for an extension.", "My classmates and I placed ~ bags by the door."],
  ["out", "aʊt", "adv. 出去；在外", "注意 out of、find out、carry out 这些固定搭配。", "The birds flew ~ of the open window.", "We ran ~ of clean containers.", "Students carried ~ a survey of local residents.", "The researchers hope to find ~ why the birds left."],
  ["own", "oʊn", "adj. 自己的", "常接在形容词性物主代词或名词所有格后，强调属于自己。", "Each group designed its ~ experiment.", "Lena wrote the entire report on her ~.", "Researchers must check their ~ calculations."],
  ["off", "ɔːf", "adv./prep. 关掉；离开", "turn off 关闭，take off 起飞，fall off 从上面掉下。", "Please switch ~ the lights to save electricity.", "The plane took ~ just after noon.", "A button fell ~ my coat.", "The storm cut ~ the village from the outside world."],
  ["old", "oʊld", "adj. 年老的；旧的", "数词加 years old 表示年龄，也与 new 对比。", "The tree is more than 200 years ~.", "How ~ is the oldest building on campus?", "The library replaced its ~ computers with new ones."],
  ["oil", "ɔɪl", "n. 油", "想到可与水分层的液体和烹饪原料。", "The dressing contained olive ~ and vinegar.", "A thin layer of cooking ~ floated on the water.", "The engine needed a fresh supply of lubricating ~."],
  ["its", "ɪts", "det. 它的", "后面接名词，表示所属。its 没有撇号。", "The bird returned to ~ nest.", "The city changed ~ name in 1920.", "Each plant was measured from ~ base to the highest leaf.", "The machine stops when ~ battery runs out."],
  ["may", "meɪ", "aux. 可能；可以", "情态动词后接动词原形，表示可能性或许可。", "These changes ~ affect the local climate.", "Students ~ borrow up to five books.", "The exact cause ~ never be known.", "The road ~ close if it snows."],
  ["met", "met", "v. 见面；达到（过去式）", "meet 的过去式或过去分词，常说 meet a requirement。", "The committee ~ twice last month.", "The project has ~ all the requirements.", "I first ~ my advisor at orientation."],
  ["mid", "mɪd", "adj. 中间的", "表示一个时期或范围的中段。", "The researchers compared the early, ~ and late stages of growth.", "The exhibit covers the early and ~ twentieth century.", "The report separates the upper, ~ and lower sections of the river."],
  ["but", "bʌt", "conj. 但是", "前后意思转折，常与 not only、not 搭配。", "The device is small ~ surprisingly powerful.", "The goal is not speed ~ accuracy.", "The team tested not only the soil ~ also the water.", "The method is simple ~ expensive."],
  ["buy", "baɪ", "v. 购买", "后接要购买的商品，注意与 by 区别。", "Visitors can ~ tickets online.", "The department plans to ~ a new microscope.", "Students must ~ their own textbooks."],
  ["big", "bɪɡ", "adj. 大的", "常见 a big difference、too big to fit。", "The box was too ~ to fit through the door.", "A small adjustment can make a ~ difference.", "The hall is ~ enough to hold a thousand people."],
  ["bad", "bæd", "adj. 坏的；糟糕的", "与 good 相对。go bad 常指食物变质。", "Milk can go ~ without refrigeration.", "The trip was canceled because of ~ weather.", "The coach discussed both good and ~ habits."],
  ["bit", "bɪt", "n. 一点", "a bit of 后接名词，a bit 可修饰比较级。", "Add a ~ of salt to the water.", "The second room was a ~ warmer than the first.", "Could you speak a ~ more slowly?"],
  ["did", "dɪd", "aux./v. 做了；过去时助动词", "一般过去时的否定或疑问句中，did 后用动词原形。", "The researchers ~ not expect such a large change.", "When ~ the museum open last year?", "Why ~ the first trial fail?", "The new method worked, but the old one ~ not."],
  ["day", "deɪ", "n. 天；白天", "注意 every day、a day 和 day and night。", "The station operates 24 hours a ~.", "The temperature changes between ~ and night.", "The team checked the traps once a ~."],
  ["dry", "draɪ", "adj./v. 干燥；晾干", "与 wet 对比，或描述水分蒸发后的状态。", "The region has a wet season and a ~ season.", "Leave the painted surface to ~ overnight.", "The towel was completely ~ after an hour in the sun."],
  ["due", "duː", "adj. 到期；由于", "due to 引出原因，be due 后接时间表示到期。", "The delay was ~ to heavy rain.", "Your final report is ~ on Friday.", "The flight was canceled ~ to poor visibility."],
  ["die", "daɪ", "v. 死亡；消失", "情态动词后用原形，die out 表示灭绝。", "Without water, most seedlings will eventually ~.", "Some languages may ~ out within a generation.", "These insects usually ~ soon after laying their eggs."],
  ["can", "kæn", "aux. 能够；可以", "表示能力或可能性，后接动词原形。", "Some birds ~ fly for days without stopping.", "How ~ we reduce energy waste?", "This instrument ~ detect very small changes.", "Visitors ~ enter only through the main door."],
  ["cut", "kʌt", "v. 切；降低", "cut down on 表示减少，cut into 表示切成。", "The sheet was ~ into four equal pieces.", "The school hopes to ~ down on food waste.", "The gardener used scissors to ~ the stems."],
  ["car", "kɑːr", "n. 汽车", "注意交通方式 by car 和 car park。", "Students can travel by bus or by ~.", "The driver parked her ~ beside the garage.", "Each passenger in the ~ must wear a seat belt."],
  ["cap", "kæp", "n. 盖子；上限", "常与 bottle、put a cap on 搭配。", "Tighten the screw ~ on the bottle.", "The city placed a ~ on annual rent increases.", "The bottle leaked because its ~ was missing."],
  ["cup", "kʌp", "n. 杯；一杯", "a cup of 后常接饮料，也可用作计量单位。", "She poured herself a ~ of tea.", "The recipe calls for half a ~ of sugar.", "The waiter placed the coffee ~ on its saucer."],
  ["get", "ɡet", "v. 得到；变得；到达", "助动词后用原形，get to 常表示到达。", "How can I ~ to the library?", "The days gradually ~ longer in spring.", "Students must ~ permission before entering.", "We hope to ~ a reply soon."],
  ["got", "ɡɑːt", "v. 得到；变得；到达（过去式）", "过去叙事中用 got，注意与 get 区分。", "We ~ to the station just before the train left.", "I ~ your message yesterday.", "As the sun set, the air ~ colder."],
  ["gas", "ɡæs", "n. 气体；燃气", "与 solid、liquid 一起出现时，表示物质的气态。", "Water can exist as a solid, a liquid or a ~.", "The balloon was filled with helium ~.", "The kitchen stove burns natural ~."],
  ["gap", "ɡæp", "n. 缝隙；差距", "a gap between 表示两个对象之间的空隙或差距。", "Light entered through a narrow ~ between the curtains.", "The program aims to close the ~ between theory and practice.", "The records show a ten-year ~ between surveys."],
  ["see", "siː", "v. 看见；理解", "情态动词后接动词原形，注意和名词 sea 同音。", "From the tower, visitors can ~ the entire valley.", "The print was too small for me to ~ clearly.", "We used a microscope to ~ the smallest cells."],
  ["sea", "siː", "n. 海", "常见 sea level、at sea、the sea。", "The town lies below ~ level.", "The river eventually flows into the ~.", "The sailors spent six months at ~."],
  ["say", "seɪ", "v. 说；表达", "常接 that 从句，疑问句中注意 what ... say。", "What does the sign ~ about parking?", "Experts ~ that the climate is changing.", "It is hard to ~ exactly when the change began."],
  ["set", "set", "v. 设置；放置；落下", "注意 set up、set aside 以及日落的表达。", "The team plans to ~ up a new weather station.", "Please ~ aside an hour for review.", "We watched the sun ~ behind the hills."],
  ["she", "ʃiː", "pron. 她", "指代女性，作主语。后面通常跟谓语。", "Maya said ~ would return the book herself.", "After Anna arrived, ~ introduced herself.", "Lena checked the results before ~ submitted her report."],
  ["six", "sɪks", "num. 六", "根据月份、倍数或加减关系推断数字。", "Half a year is ~ months.", "An ordinary cube has ~ faces.", "Three pairs of gloves contain ~ individual gloves."],
  ["sum", "sʌm", "n. 总和；总额", "the sum of 指加在一起得到的结果。", "The ~ of three and four is seven.", "The prize included a large ~ of money.", "The total is the ~ of all the individual costs."],
  ["sun", "sʌn", "n. 太阳", "关注日出、日落和太阳光等线索。", "The ~ rises in the east.", "The planets in our solar system orbit the ~.", "The Earth takes about a year to travel around the ~."],
  ["put", "pʊt", "v. 放置", "常接宾语和位置，put away 表示收好。", "Please ~ the books back on the shelf.", "The staff asked us to ~ away our phones.", "Where did you ~ the keys after opening the lab?"],
  ["per", "pɜːr", "prep. 每；每一", "放在两个计量单位之间，表示速率或单价。", "The bus traveled at 60 kilometers ~ hour.", "The fee is five dollars ~ person.", "The instrument takes ten readings ~ second.", "The heart rate was 70 beats ~ minute."],
  ["pay", "peɪ", "v. 支付；注意", "注意 pay for、pay attention to。", "Visitors must ~ for parking.", "Please ~ attention to the units on the graph.", "How much did you ~ for the book?"],
  ["pen", "pen", "n. 笔", "书写工具，常和 ink 或 pencil 对比。", "Use a black ink ~ to sign the form.", "I borrowed a ~ because my pencil broke.", "The ink in my ~ had dried up."],
  ["let", "let", "v. 让；允许", "let + 人或事物 + 动词原形，不加 to。", "Please ~ me know if you need help.", "The guide would not ~ us enter the cave.", "Open the windows to ~ fresh air in."],
  ["lay", "leɪ", "v. 放置；产卵；躺（过去式）", "表示下蛋时搭配 eggs，放置物品后有直接宾语。", "Most birds ~ eggs in spring.", "Please ~ the map flat on the table.", "Female turtles return to shore to ~ their eggs."],
  ["lie", "laɪ", "v. 躺；位于", "表示平躺或位于某地时不直接接表示物品的宾语。", "Patients should ~ down before the test.", "Several small islands ~ off the coast.", "The dogs like to ~ in the shade."],
  ["low", "loʊ", "adj. 低的", "与 high 对比，常修饰温度、水位或价格。", "The price was unusually ~ for this time of year.", "The beach is wider at ~ tide.", "Temperatures range from a ~ of five to a high of twenty."],
  ["lot", "lɑːt", "n. 大量；地块", "a lot of 表示大量，parking lot 指停车场。", "The project requires a ~ of time.", "We learned a ~ about bird migration.", "The campus parking ~ closes at midnight."],
  ["use", "juːz", "v. 使用", "动词后接工具或方法，常见 use something to do。", "Researchers ~ satellites to monitor sea ice.", "Visitors may ~ the computers for free.", "The guide showed us how to ~ the compass."],
  ["via", "ˈvaɪə", "prep. 经由；通过", "后接传递渠道或中途经过的地点。", "We received the results ~ email.", "The train travels from London to Edinburgh ~ York.", "The sensor sends data ~ a wireless network."],
  ["yet", "jet", "adv./conj. 尚未；然而", "否定句末常表示还没有，也可以连接转折的两部分。", "The samples have not arrived ~.", "Nobody has solved the puzzle ~.", "The device is small, ~ it produces a strong signal."],
  ["yes", "jes", "adv. 是；对", "与 no 相对，表示肯定的回答。", "Answer each question with either ~ or no.", "The vote was evenly split between ~ and no.", "She nodded and said ~ to the invitation."],
  ["you", "juː", "pron. 你；你们", "直接面向读者或听者，可作主语或宾语。", "Could ~ please send me the slides?", "What would ~ do in this situation?", "Thank ~ for taking part in the study."],
  ["add", "æd", "v. 加；补充", "add A to B 表示把 A 加入 B。", "Please ~ your name to the list.", "If you ~ three to five, you get eight.", "The researchers decided to ~ another variable to the model."],
  ["ago", "əˈɡoʊ", "adv. 以前", "时间长度加 ago，表示从现在往前数。", "The study began ten years ~.", "A few hours ~, the sky was clear.", "The volcano last erupted two centuries ~."],
  ["air", "er", "n. 空气", "常与 pressure、quality、pollution 搭配。", "The monitor measures ~ quality inside the room.", "Warm ~ rises above cooler layers of the atmosphere.", "The balloon was filled with hot ~."],
  ["age", "eɪdʒ", "n. 年龄；时代", "注意 at the age of 和 the age of。", "She entered college at the ~ of sixteen.", "Tree rings can help determine the ~ of a tree.", "Children under the ~ of six enter free."],
  ["ask", "æsk", "v. 询问；要求", "ask a question 表示提问，ask someone to do 表示要求某人做。", "Students may ~ questions after the lecture.", "Could you ~ the guide to speak more slowly?", "Please ~ for permission before taking photos."],
  ["aim", "eɪm", "n./v. 目标；旨在", "the aim of 表示目的，aim to do 表示力求做到。", "The main ~ of the study was to measure water loss.", "The organizers ~ to reduce waste by half.", "The project has one clear ~ in mind, namely to save energy."],
  ["act", "ækt", "v. 起作用；行动", "act as 表示充当，act on 可指对某物起作用。", "Trees can ~ as natural wind barriers.", "We must ~ quickly to protect the nest.", "These enzymes ~ on proteins in food."],
  ["aid", "eɪd", "n./v. 帮助；援助", "注意 first aid、financial aid 等搭配。", "All guides receive training in first ~.", "The university provides financial ~ to students in need.", "The diagram serves as a visual ~ during the lecture."],
  ["end", "end", "n./v. 结束；末端", "常见 at the end of 和 come to an end。", "The library stands at the ~ of the street.", "The season came to an ~ in May.", "Please save questions until the ~ of the talk."],
  ["eat", "iːt", "v. 吃", "作摄食的动作，后接食物。", "These birds ~ mostly insects.", "What do young turtles ~ in the wild?", "Visitors must not ~ or drink in the gallery."],
  ["ear", "ɪr", "n. 耳朵", "关注听觉、声音或平衡等线索。", "Sound waves enter the outer ~ through the ear canal.", "The inner ~ plays a role in balance.", "She held the phone to her left ~."],
  ["eye", "aɪ", "n. 眼睛", "关注视觉，也用于 the naked eye 表示肉眼。", "The cells are too small to see with the naked ~.", "Light enters the ~ through the pupil.", "The doctor tested the vision in each ~ separately."],
  ["egg", "eɡ", "n. 卵；蛋", "常与 lay、hatch、shell 搭配。", "The chick emerged from the ~ after three weeks.", "The bird laid a single ~ in the nest.", "The outer shell protects the developing embryo inside the ~."],
  ["ice", "aɪs", "n. 冰", "注意 sea ice 和 ice melts 等表达。", "When water freezes, it turns into ~.", "The lake was covered by a thick layer of ~.", "As the temperature rose, the ~ began to melt."],
  ["ill", "ɪl", "adj. 生病的", "fall ill 和 become ill 都表示生病。", "The speaker fell ~ and canceled the lecture.", "Several people became ~ after drinking the water.", "The patient was too ~ to travel."],
  ["key", "kiː", "n./adj. 关键；钥匙", "the key to 表示……的关键，key 也可直接修饰名词。", "The ~ to success is regular practice.", "Temperature is a ~ factor in plant growth.", "The guard used a ~ to unlock the door."],
  ["kid", "kɪd", "n. 小孩", "口语中常指儿童，也可以指小山羊。", "When I was a ~, I collected shells on this beach.", "My younger brother is still a ~ in elementary school.", "A baby goat is called a ~."],
  ["run", "rʌn", "v. 运行；跑", "情态动词后用原形，run a test 表示进行测试。", "The machine can ~ for hours on one battery.", "The team needs to ~ another test.", "How fast can a cheetah ~?"],
  ["ran", "ræn", "v. 运行；跑（过去式）", "run 的过去式，注意表示过去的时间状语。", "Yesterday the researchers ~ three experiments.", "The athlete ~ a marathon last Sunday.", "The printer ~ out of paper during yesterday's class."],
  ["row", "roʊ", "n. 一排；一行", "注意 in a row 表示连续，front row 表示前排。", "We sat in the front ~ of the theater.", "It rained for five days in a ~.", "Each horizontal ~ of the table contains six numbers."],
  ["ray", "reɪ", "n. 光线；射线", "常见 a ray of light 和 a ray of sunlight。", "A single ~ of light passed through the slit.", "The mirror reflected a ~ of sunlight.", "The diagram shows how a light ~ bends as it enters water."],
  ["raw", "rɔː", "adj. 未处理的；生的", "raw data 指原始数据，raw materials 指原材料。", "The researchers stored the ~ data before processing it.", "The factory turns ~ materials into finished goods.", "The chef kept ~ meat separate from cooked food."],
  ["red", "red", "adj. 红色的", "根据颜色对比、交通信号或血细胞辨认。", "Drivers must stop when the traffic light turns ~.", "Hemoglobin gives blood its ~ color.", "The three primary colors of light are ~, green and blue."],
  ["try", "traɪ", "v. 尝试", "常用 try to do 或 give it a try。", "If the first attempt fails, ~ again.", "The team decided to ~ a different method.", "The idea seems promising, so give it a ~."],
  ["tie", "taɪ", "v./n. 系；平局", "tie a knot 表示打结，a tie 也表示比分相同。", "Please ~ the rope to the post.", "The match ended in a ~ with both teams scoring twice.", "The guide showed us how to ~ a knot."],
  ["tax", "tæks", "n. 税", "注意 income tax 和 sales tax 等搭配。", "The price includes sales ~.", "The city introduced a ~ on disposable bags.", "Workers pay income ~ on their earnings."],
  ["saw", "sɔː", "v. 看见（过去式）", "see 的过去式，表示过去亲眼看到某事。", "Yesterday we ~ a whale near the coast.", "I first ~ this painting in 2019.", "The students described what they ~ through the microscope yesterday."],
  ["sit", "sɪt", "v. 坐", "注意 sit down 和 sit next to。", "Please ~ down and open your books.", "Where would you like to ~ during the talk?", "Visitors may ~ on the benches outside."],
  ["wet", "wet", "adj. 湿的", "与 dry 对比，常见 wet season 和 get wet。", "The ground was still ~ after the rain.", "Keep the camera dry and do not let it get ~.", "Rainfall increases sharply in the ~ season."],
  ["web", "web", "n. 网；网络", "注意 spider web 和 food web。", "A spider uses its ~ to catch insects.", "A food ~ shows how several food chains are connected.", "The spider repaired its damaged ~ overnight."],
  ["war", "wɔːr", "n. 战争", "常与 peace、conflict、treaty 等语境相关。", "The treaty brought the ~ to an end.", "The two countries were at ~ for several years.", "The historian studies periods of ~ and peace."],
  ["men", "men", "n. 男性（复数）", "man 的复数，常与 women 并列。", "The survey included equal numbers of ~ and women.", "Two ~ and three women served on the panel.", "Both ~ and women competed in the event."],
  ["man", "mæn", "n. 男子；人", "表示单个成年男性时用单数 man。", "An elderly ~ and his wife approached the desk.", "The painting shows a young ~ holding his son's hand.", "One ~ and two women volunteered to speak."],
  ["odd", "ɑːd", "adj. 奇数的；奇怪的", "数字语境里与 even 相对，也可指不寻常。", "Seven is an ~ number.", "The houses on this side have ~ numbers, while those opposite have even numbers.", "Every integer is either even or ~."],
  ["job", "dʒɑːb", "n. 工作；岗位", "注意 apply for a job 和 job interview。", "The student applied for a part-time ~ at the library.", "She prepared carefully for her ~ interview.", "The main ~ of the heart is to pump blood."]
 ];
 const entries=new Map(rows.map(([w,ipa,cn,why,...sentences])=>[w,{w,ipa,cn,why,sentences,sentence:sentences[0],src:'short',cut:1}]));
 const words=[...entries.keys()],count=rows.reduce((n,r)=>n+r.length-4,0);
 const get=w=>entries.get(w);
 const key=w=>w[0]+'_'.repeat(w.length-1);
 const groups=new Map();
 for(const w of words){
  const id=key(w);
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(w);
 }
 groups.set('and_are',['and','are']);
 const scopes={all:'全部短词',one:'只练 1 空',two:'只练 2 空',...Object.fromEntries([...groups].filter(([,list])=>list.length>1).map(([k,list])=>[k,(k==='and_are'?'a__':k)+' · '+list.join(' / ')]))};
 const pool=scope=>groups.get(scope)||words.filter(w=>scope==='all'||w.length===(scope==='one'?2:3));
 const storage='fluentlab-short-examples-v1';
 let cursors={};
 try{cursors=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 function build(ids,n,scope){
  // In a targeted contrast set, rotate through several examples per spelling.
  const idsOut=[],examples=[],used={};
  const target=groups.has(scope)?Math.max(n,ids.length):ids.length;
  let pending=[...new Set(ids)];
  while(pending.length&&idsOut.length<target){
   for(const w of shuffled(pending)){
    const len=get(w).sentences.length;
    const i=used[w]||0;
    idsOut.push(w);
    examples.push(((Number(cursors[w])||0)+i)%len);
    used[w]=i+1;
    if(idsOut.length===target)break;
   }
   pending=pending.filter(w=>used[w]<get(w).sentences.length);
  }
  return {ids:idsOut,examples,scope};
 }
 function remember(w,i){
  cursors[w]=(i+1)%get(w).sentences.length;
  try{localStorage.setItem(storage,JSON.stringify(cursors))}catch{}
 }
 function launcher(){
  return `<a class="sw-launch" href="#vocab/short"><span class="sw-symbol" aria-hidden="true">b<span>_</span>　a<span>__</span></span><span><b>短词辨析</b><small>${words.length} 个短词 · ${count} 道语境填空</small></span>${icon('go',18)}</a>`;
 }
 function intro(scope,button){
  const options=['all','one','two','b_','and_are','a__','i_','o_'];
  const labels={'b_':'be / by',and_are:'and / are'};
  return `<section class="panel sw-intro"><div class="heading"><h2>同一个词头，换个句子怎么填？</h2><small>原创 · ${count} 句</small></div>
   <p>只看首字母和空数，结合前后文补全。比如 <b>b_</b> 可以是 be 或 by，<b>a__</b> 可以是 and、are 等。</p>
   <div class="sw-groups">${options.map(k=>button('scope:'+k,labels[k]||(groups.has(k)?k:scopes[k]),'chip'+(k===scope?' active':''))).join('')}</div>
   </section>`;
 }
 function render(round,tools){
  const {button,bookmark,removeButton,sound,back}=tools;
  const i=round.done.length,w=round.ids[i],n=w.length-1,r=round.result;
  const {sentences,why,cn,ipa}=get(w);
  const [left,right]=sentences[round.examples[i]].split('~');
  const input=`<span class="slots" style="--count:${n}"><input id="sw-answer" type="text" aria-label="填写缺少的 ${n} 个字母" maxlength="${n}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(round.typed||'')}"><span class="gap-lines" aria-hidden="true">${'<i></i>'.repeat(n)}</span></span>`;
  const others=groups.get(key(w)).filter(s=>s!==w);
  const wrong=round.typed&&w[0]+round.typed;
  const other=others.includes(wrong)?wrong:others[0];
  view.innerHTML=`<div class="nb-study sw-study">
   <div class="heading">${back}<b>短词辨析</b><small>${i+1} / ${round.ids.length}</small></div>
   ${meter(i+Number(!!r),round.ids.length)}
   <section class="panel">
    <div class="heading"><b>只补 ${n} 个字母</b><div class="flex">${bookmark(w)}${removeButton}</div></div>
    <div class="sw-sentence" lang="en">${esc(left)}<span class="sw-word">${w[0]}${r?'<strong>'+w.slice(1)+'</strong>':input}</span>${esc(right)}</div>
    ${r?`<div class="nb-reveal ${r.ok?'':'again'}" role="status">
      <b>${r.ok?'填对了':(wrong?'你填的是 '+esc(wrong):'本题未作答')+' · 应填 '+w.slice(1)}</b>
      <div class="flex"><h3>${w}</h3><small>/${esc(ipa)}/</small>${sound(w)}</div>
      <p>${esc(cn)}</p><p class="sw-why">${esc(why)}</p>
      ${other?`<div class="sw-compare"><b>对比 ${other}</b>　${esc(get(other).cn)}<p lang="en">${esc(get(other).sentences[0]).replace('~','<strong>'+other+'</strong>')}</p></div>`:''}
     </div>`:`<div class="sw-help">${round.hint?esc(cn):button('shortHint','查看词义提示','inline v-entry')}</div>`}
    <div class="nb-bottom">${r?button('next',(i+1===round.ids.length?'查看结果':'下一句')+' '+icon('arrow',17),'btn primary'):button('no','不会')+button('shortCheck','提交 '+icon('check',17),'btn primary')}</div>
    <small class="nb-key">${r?'按 Enter 继续':'每条短线填一个字母 · 按 Enter 提交'}</small>
   </section></div>`;
  window.scrollTo(0,0);
  if(!r)$('#sw-answer').focus({preventScroll:true});
 }
 return {words,count,get,key,pool,scopes,build,remember,launcher,intro,render};
})();
