// World lengths in tiles, camera angles in radians.
// Buying more districts: price of the next one = base x growth^(districts already bought) x (1 + level x levelShare).
// waterTools may stand on a water tile that touches land; labels: district names fade in between these camera heights.
export const territory={base:30000000,growth:1.55,levelShare:.15,waterTools:['bridge','pier','ferry','marina'] as string[],labels:{near:60,far:130,alpha:.6,width:30,lift:1}}
export const world={size:240,district:48,start:12,riverWidth:10,canalWidth:2.4,coast:85,islandX:42,islandZ:101,seed:726,river:[12,17,5,8],west:[-12,4,11],east:[14,5,14],shore:[5,18,2,5],islandRadius:[14,8],texture:2048,homeX:7}
export const view={portraitFit:0.66,near:2,far:425,initial:71,pitch:0.78,yaw:0.38,fov:45,minPitch:0.16,maxPitch:1.51,turn:0.006,pan:0.85,wheel:0.001,ratios:[0.8,1.35,2],batteryFps:30,lod:140}
// Housing, jobs, travel, environment, safety, health, education, leisure.
export const weights=[15,15,15,15,10,10,10,10]

// First-city tuning. Money in THB, simulation time in hours. Unpriced zoning is free.
// Daily sales, asset valuations, demand and starting happiness are prototype estimates.
export const cityRules={
 starts:[[-12,9,12],[96,0,14],[-48,76,21]], roadHalf:9, zoom:25,
 funds:[200000000,100000000,40000000,0],hardDebt:10000000,free:3,
 prices:{workshop:6000000,minimart:2000000,mallsmall:30000000,mallmid:90000000,demolish:0,fire:4000000,school:20000000,secondary:80000000,park:1000000,tree:30000,walk:50000,lamp:30000,cctv:200000,buried:150000,solar:30000000,gas:900000000,plant:120000000,sewage:200000000,bin:20000,truck:500000,transfer:2000000,recycle:5000000,burn:30000000,dump:1000000,pipe:80000,pump:5000000,pond:3000000,levee:4000000,tunnel:3000000000,flat:0,hospital:150000000,station:40000000,brigade:35000000,avenue:600000,soi:120000,road:250000,home:0,shop:0,police:3000000,clinic:5000000,signal:1500000,win:200000,busstop:300000,depot:20000000,pier:5000000,market:8000000,seawall:6000000,track:500000,streetfood:30000000,weekend:50000000,backpack:40000000,boxing:80000000,themepark:600000000,conference:2000000000,mangrove:8000000,beach:30000000,beachshop:2000000,bungalow:15000000,resort:300000000,poolvilla:150000000,ferry:80000000,bridge:2000000000,busstation:30000000,university:800000000,orchid:6000000,shrimp:8000000,textile:40000000,carplant:120000000,techoffice:250000000,railyard:150000000,deepport:900000000,cargo:700000000,skystation:300000000,monorail:250000000,subway:900000000,airport:2500000000,marina:600000000,farm:3000000,mill:20000000,factory:60000000,warehouse:30000000,riverport:80000000,youth:8000000,justicehub:5000000,court:40000000,crimecourt:150000000,probation:10000000,prison:200000000,jobcenter:10000000,hostel:3000000,hotel:60000000,luxury:400000000,temple:5000000,floating:12000000,tower:900000000,rowhouse:12000000,socialflat:150000000,parking:60000000,boulevard:1200000,expressway:8000000,water:11000000},
 delay:7.5,capacity:[0,4,5,8],radius:6,footfall:20,undo:10,demolishMax:900,
 wage:400,sales:8000,shophouseSales:16000,starterShops:9,roadAnnual:.01,policeMonthly:60000,clinicMonthly:100000,
 year:2026,days:365,month:30,april:3,homeValue:1500000,shopValue:3000000,
 landRates:[.1,.3],landMax:[.3,1.2],taxCap:15,percent:100,
 levelPeople:1000,levelMood:50,reward:10000000,loan:3000000,warningDays:3,
 rush:[[7,9],[17,19]],mood:45,waterBonus:10,serviceBonus:5,
 retail:{minimart:3,mallsmall:14,mallmid:36} as Record<string,number>,
 baseDemand:[85,55,10,15,20],taxPenalty:3,shopJobs:12,
 maxSpeed:10,tutorialEnd:5,saveKey:"bangkok-city-v1"
}

// Phase 2. Travel costs are minutes per road tile. Unspecified costs, capacities,
// per-person utility charges and group modifiers are tunable prototype values.
export const services={
 ranges:{police:8,fire:10,clinic:10,school:15,park:5,bin:8},
 minutes:{soi:1.5,road:1,main:.65,avenue:.65,boulevard:.5,expressway:.3},
 monthly:{depot:500000,fire:70000,hospital:2000000,station:600000,brigade:500000,school:100000,secondary:250000,park:20000},
 locks:{mallsmall:2,mallmid:4,rowhouse:2,socialflat:2,seawall:3,track:4,streetfood:3,weekend:3,backpack:4,boxing:4,themepark:4,conference:5,mangrove:2,beach:3,beachshop:3,bungalow:3,resort:4,poolvilla:5,ferry:4,bridge:5,busstation:3,university:4,orchid:3,shrimp:3,textile:3,carplant:4,techoffice:5,railyard:4,deepport:5,cargo:5,skystation:4,monorail:4,subway:5,airport:5,marina:5,farm:2,mill:2,factory:3,warehouse:3,riverport:3,youth:2,justicehub:2,court:3,crimecourt:5,probation:3,prison:4,jobcenter:4,hostel:2,hotel:3,luxury:4,temple:2,floating:2,tower:5,parking:3,pier:2,busstop:2,depot:2,boulevard:3,expressway:3,school:2,secondary:2,cctv:2,flat:2,hospital:3,station:3,brigade:3,avenue:3,tunnel:6},
 overlays:['walk','lamp','cctv','buried','pipe'],drain:{pipe:1,pump:15,pond:10,levee:5,tunnel:40},
 base:60,maximum:100,storm:80,repair:15000,relief:72,leakYears:30,fill:50000,
 threshold:10000,coverage:70,reward:50000000,flatSize:120,rangeLarge:24,rangeSecondary:40,
 groupFocus:[2,1,2,6,6,5,1],
 scores:{dry:10,housing:90,outage:15,taxLimit:10,highTax:50,work:85,flood:5,noWalk:60,good:95,trash:30,wire:10,dirty:15,pollution:10,basic:25,police:25,fire:15,light:20,camera:15,unserved:40,noSchool:35},
 income:[15000,35000,75000],groups:7,gridFee:2,waterFee:1,sunrise:6,sunset:18,
 demandFloor:15,shopLoad:12,bonus:15,penalty:20,assetBonus:1.1,repairGood:24,satisfyFloor:.3,satisfySlow:4
}

// Phase 3. Capacities are vehicles per hour per direction from the road table in docs/design.md.
// Trip rates, mode costs, junction efficiency, police boost, accident rates and the hourly
// demand profile are tunable prototype values. Rain slowdown (30%) comes from the design text.
// Two clocks. The visual clock drives sun, lights, traffic and rush hours: one day is 12 real
// minutes at 1x, 4 at 3x and 72 seconds at 10x. The economy calendar (date, taxes, rents,
// loans, festivals) keeps its own speed: one day is 24 seconds at 1x, so a year lasts about 48
// minutes at 3x. Both follow pause, 1x, 3x and 10x.
// Pacing benchmarks from the design, not timers or eligibility gates.
export const pacing={years:25,minSeconds:120,maxSeconds:180}
export const clock={visualDaySeconds:720,economyDaySeconds:24,hoursPerDay:24}
export const traffic={
  capacity:{soi:400,road:1200,main:1200,avenue:3000,boulevard:5000,expressway:8000},
 roads:['soi','road','avenue','boulevard','expressway'],toll:25,
 boat:{range:6,perTile:.3,wait:8,fare:15},
 policies:{busLane:{cost:20000,road:.85,business:0},flex:{cost:0,peak:.85,lift:1.15,business:.03},noParking:{cost:0,road:1.1,business:.05},truckBan:{cost:0,business:.05}} as Record<string,{cost:number,road?:number,peak?:number,lift?:number,business:number}>,fare:{min:8,max:25,start:12},
 rain:.7,unsignalled:.6,conflict:.25,peakHour:8,signalEfficiency:.85,police:1.25,greenMin:20,greenMax:80,greenAuto:50,
 tripsPerPerson:.6,destinations:3,occupancy:1.3,busLoad:40,busUnit:2.5,winUnit:.4,
 profile:[[0,.25],[1,.15],[5,.15],[6,.5],[7,1],[9,1],[10,.6],[12,.7],[14,.6],[16,.6],[17,1],[19,1],[20,.7],[22,.5],[23,.35],[24,.25]] as [number,number][],
 vehicles:{caps:[120,300,600],perPerson:.06,minimum:4,speed:50,dotDistance:55,fadeTiles:1.5,saverShare:.5,nightBelow:.3,
  mix:{day:{car:.52,moto:.16,taxi:.1,tuk:.08,bus:.08,truck:.06},night:{car:.18,moto:.33,taxi:.28,tuk:.07,bus:.02,truck:.12}} as Record<string,Record<string,number>>,
  homebound:[[0,.15],[12,.15],[15,.5],[17,.85],[24,.85]] as [number,number][]},
 delay:{a:.15,b:4},
 mode:{parking:3,carFuel:2,walkMin:1.2,wait:{bus:6,win:2},busSlow:1.3,winFast:.8,fare:{bus:12,win:20},valueOfTime:1.5,spread:8,busRange:6,winRange:4,winMaxTiles:14},
 colors:[[.5,'#3fbf5d'],[.8,'#f2d544'],[1,'#f08a2c'],[99,'#d9362b']] as [number,string][],
 accident:{base:.002,signal:.25,free:.7},dutyDaily:50000,carsPerCell:4,carsFlow:120
}

// Phase 4. Rental yields follow the design table: market 18%, row houses 7%, social flats 5.6%,
// parking 10% a year at full occupancy. Rates, loans, budget effects, burden and sign fees are
// prototype values. Money in THB, rent per unit per month unless noted.
// Insight: advisors, City Balance Index, Livable City bonus and weekly news.
export const insight={livable:70,streak:30,reward:20000000,newsEvery:7,newsKeep:12,costFloor:1000000,top:3,
 revenueSpan:50,advisors:['finance','utilities','waste','environment','safety','health','education','housing','traffic'],
 urgency:{water:1,power:1,flood:1,sewage:.8,waste:.7,wire:.4,dark:.5,walk:.4,coverage:.6,rent:.6,deficit:.9,transit:.5},
 severity:{coverage:.7,deficit:.8,rent:.6,transit:.5},busPeople:200,
 papers:['ข่าวเช้าบางกอก','เสียงชาวซอย','เดอะซิตี้โพสต์จำลอง']};
// Progression: levels 4 to 7, history, polls and elections, heatmap layers.
export const progress={names:['ชุมชน','ตำบล','อำเภอ','เมือง','นคร','มหานคร','มหานครโลก'],
 next:{4:{people:50000,pillars:50,tourists:0,reward:200000000},5:{people:250000,pillars:0,tourists:1000000,reward:1000000000},
  6:{people:1000000,pillars:65,tourists:5000000,reward:3000000000},7:{people:5000000,pillars:70,tourists:30000000,reward:0}} as Record<number,{people:number,pillars:number,tourists:number,reward:number}>,
 maxLevel:7,history:{every:7,keep:104},labour:{share:.62,growthSamples:52,growthCap:999},
 governor:{weights:{income:.25,jobs:.2,safety:.15,health:.15,education:.15,clean:.1},incomeTarget:900,low:25,letterDays:7,decay:1,trendDays:7,bonusKinds:['temple','park'] as string[],bonusEach:1,bonusCap:5,grant:{perHead:2000,step:5,max:15,cut:5,cutBelow:40,jobless:5,approval:60},
  // Election: approval needed by mode (easy, normal, hard, sandbox); a lost term can be restarted for a fine.
  election:{pass:[50,55,60,0],fineShare:.1,fineMin:5000000},
  // Growth order: what a home needs before it reaches each tier.
  // The order starts once the city has growthFrom residents, so the first streets of the tutorial still grow on their own.
  growth:{2:['jobs'],3:['clinic','police','school']} as Record<number,string[]>,growthFrom:150,
  // Labour balance per district: jobs per industry building; more industry jobs than workers (plus slack) cuts income and adds pollution.
  work:{jobs:{workshop:25,farm:20,orchid:10,shrimp:15,mill:40,factory:120,textile:80,carplant:200,techoffice:150,warehouse:30} as Record<string,number>,slack:.15,outputLoss:.5,pollution:30}},
 poll:{moodWeight:.6,balanceWeight:.4,keep:8,electionYears:4,win:50,prize:20000000},
 layers:['mood','housing','work','commute','environment','safety','health','education','leisure','land','rent','income'],
 landScale:[.8,.3],rentScale:.6};
// Tourism: attractions pull tourists, lodging holds them, high season is Nov to Feb.
export const tourism={rooms:{hostel:40,hotel:200,luxury:400,bungalow:20,resort:80,poolvilla:10} as Record<string,number>,
 roomPrice:{hostel:600,hotel:2500,luxury:9000,bungalow:1500,resort:4500,poolvilla:12000} as Record<string,number>,
 attract:{temple:300,floating:600,tower:3000,marina:1500,streetfood:500,weekend:700,backpack:600,boxing:400,themepark:2500,conference:1200} as Record<string,number>,
 beach:{rooms:['bungalow','resort'],pull:60,cleanMin:.3,shop:20000,reach:2,erosion:{radius:3,guards:['mangrove','levee','seawall'],news:'ชายหาดถูกกัดเซาะ'},fest:{cost:20000000,days:3,boost:1,mood:2}},
 island:{rooms:['poolvilla'],bridgeBoost:.3,bridgePenalty:.3},
 bus:{arrive:150,dayTrip:600},
 base:20,stay:2.5,occupancy:.8,spend:1500,seasonMonths:[10,11,0,1],seasonBoost:1.5,
 taxSoft:2,taxDrop:.15,ratingMin:1,ratingMax:5,ratingWeights:[.4,.3,.3],starBoost:.25,
 festivals:[
  {key:'songkran',month:3,day:13,revenue:30000000,need:{bin:4,police:60,clinic:50,bus:1}},
  {key:'loy',month:10,day:15,revenue:50000000,need:{bin:6,police:70,clinic:60,bus:2}},
  {key:'newyear',month:11,day:31,revenue:80000000,need:{bin:8,police:80,clinic:70,bus:3}}] as {key:string,month:number,day:number,revenue:number,need:Record<string,number>}[],
 alerts:[60,30],airportBoost:.5,
 rail:{radius:25,share:.12,landBoost:.15,fare:20,kinds:['skystation','monorail','subway']},
 worldEvents:[
  {key:'concert',month:1,day:14,revenue:300000000,level:5,need:{bin:10,police:80,clinic:70,bus:4}},
  {key:'grandprix',month:10,day:22,revenue:900000000,level:6,need:{bin:14,police:85,clinic:75,bus:6}},
  {key:'expo',month:0,day:10,revenue:3000000000,level:7,need:{bin:20,police:90,clinic:80,bus:10}},
  {key:'boxfight',month:5,day:5,revenue:50000000,level:3,venue:['boxing'],need:{bin:4,police:60,clinic:50,bus:2}},
  {key:'islandfest',month:0,day:20,revenue:120000000,level:3,venue:['ferry','bridge'],need:{bin:6,police:65,clinic:55,bus:3}},
  {key:'beauty',month:8,day:12,revenue:80000000,level:5,venue:['conference'],need:{bin:8,police:75,clinic:65,bus:4}}] as {key:string,month:number,day:number,revenue:number,level:number,venue?:string[],need:Record<string,number>}[],
 track:{min:2,gap:1,perTrain:12,maxTrains:99},
lowReadiness:.5,moodHit:3};
// Safety and justice: crime from conditions, then police, court, probation, prison, release.
export const safety={base:10,dark:6,noSchool:5,noPolice:6,burden:5,cctvCut:.15,cctvMax:.45,youthCut:.2,youthMax:.4,youthRange:15,
 arrestBase:.25,arrestCover:.45,arrestCctv:.15,smallShare:.8,mediation:.3,mediationMax:.6,
 court:10,crimecourt:20,probation:100,prisonCap:2000,release:180,reoffendBase:.4,reoffendCrowd:.2,reoffendJob:.15,reoffendEcho:.1,
 backlogPenalty:.1,backlogMax:15,crowdPenalty:5,month:30};
// Random events and disasters: small ones about every 2 weeks, big ones once or twice a year.
export const events={smallEvery:14,bigPerYear:2,
 // Share of small events that are good news, by mode (easy, normal, hard, sandbox).
 goodOdds:[.6,.5,.4,.5],
 kinds:{
  flood:{months:[6,7,8,9],big:true,hours:48,prep:5000000,emergency:true},
  haze:{months:[11,0,1,2],big:true,hours:240,prep:3000000,penalty:15},
  heat:{months:[3,4],big:true,hours:72,prep:8000000,emergency:true},
  fire:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:1,prep:2000000,emergency:true},
  sinkhole:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:1,prep:1000000,cost:2000000},
  pipe:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:1,prep:1000000,cost:800000},
  slowdown:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:true,hours:720,prep:4000000,cut:.2},
  // Good news: a one-off gain; hours is how long the news item stays on the active list.
  sponsor:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:72,prep:0,good:true,gain:3000000},
  filmcrew:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:120,prep:0,good:true,gain:1500000},
  fair:{months:[0,1,2,3,4,5,6,7,8,9,10,11],big:false,hours:48,prep:0,good:true,gain:2000000}
 } as Record<string,{months:number[],big:boolean,hours:number,prep:number,emergency?:boolean,penalty?:number,cost?:number,cut?:number,good?:boolean,gain?:number}>,
 prepCut:.5,keep:20};
// Trade: farms and mills make rice, factories and warehouses make goods, shops buy them. What the
// city cannot supply is imported at +20%; the surplus is exported through a river port.
// Medals and challenge scenarios. Each medal is a rule checked once a day; each earns a small reward.
export const medals={reward:2000000,
 list:{
  first:{people:1000},town:{people:50000},debtFree:{people:5000,days:30},dryYear:{days:365,level:3},
  rail100:{stations:100},rail10:{stations:10},tourists:{count:1000000},balance:{index:70},safe:{crime:10,people:20000},
  clean:{env:70,month:10},comeback:{level:3},flood:{mood:55,within:60},world:{level:7}},
 order:['first','town','rail10','rail100','debtFree','dryYear','tourists','balance','safe','clean','comeback','flood','world']};
// Community products: 4 categories, one or two specialities per district. raw = the building that
// supplies the material. Prices in THB per unit at quality 1.
export const products={
 catalog:[
  {key:'sweets',cat:'food',raw:'farm',price:180},{key:'handwoven',cat:'cloth',raw:'textile',price:650},
  {key:'wicker',cat:'ware',raw:'farm',price:420},{key:'garland',cat:'jewel',raw:'orchid',price:300},
  {key:'driedfish',cat:'food',raw:'shrimp',price:220},{key:'batik',cat:'cloth',raw:'textile',price:520},
  {key:'woodcarving',cat:'ware',raw:'orchid',price:900},{key:'pearl',cat:'jewel',raw:'shrimp',price:1500}] as {key:string,cat:string,raw:string,price:number}[],
 perWorkshop:40,rawPerBuilding:60,rawCost:.3,importCost:.55,
 outlets:['market','minimart','mallsmall','mallmid','floating','weekend','streetfood','beachshop'],perOutlet:30,
 ports:['pier','riverport','deepport','cargo'],exportShare:.6,
 maxQuality:5,educationStep:34,qualityStep:.25,invest:{cost:15000000,max:2},
 touristBoost:.3,festivalBoost:.5,
 // Seasons by month (0 = January): farm yield multiplier, and PM2.5 points taken off cleanliness in the hot months.
 season:{rainy:[4,5,6,7,8,9],hot:[2,3],farm:{rainy:1.2,cool:1,hot:.8} as Record<string,number>,hotHaze:8}};
export const trade={
 freightBoat:{items:['rice','seafood','goods','cloth'],cut:.5},
 // producer building -> item and daily yield
 producers:{farm:{item:'rice',yield:25},orchid:{item:'orchid',yield:10},shrimp:{item:'seafood',yield:15},factory:{item:'goods',yield:30},
  textile:{item:'cloth',yield:20},carplant:{item:'parts',yield:12},techoffice:{item:'digital',yield:15}} as Record<string,{item:string,yield:number}>,
 items:['rice','seafood','goods','cloth','orchid','parts','digital'],
 demand:{rice:3,seafood:1,goods:2,cloth:1,orchid:0,parts:0,digital:0} as Record<string,number>,
 price:{rice:40,seafood:90,goods:120,cloth:70,orchid:600,parts:900,digital:800} as Record<string,number>,
 // export channels: building, units per day, fee per unit, items it can carry
 channels:{riverport:{cap:500,fee:20,items:['rice','seafood','goods','cloth']},railyard:{cap:800,fee:15,items:['goods','cloth','parts']},
  deepport:{cap:3000,fee:30,items:['rice','seafood','goods','cloth','parts']},cargo:{cap:400,fee:60,items:['orchid','goods','parts','seafood']}} as Record<string,{cap:number,fee:number,items:string[]}>,
 skilled:['carplant','techoffice'],stored:['goods','cloth','parts'],mill:{capacity:200},warehouse:{capacity:300},
 importMarkup:.2,rawShare:.5,harvestMonths:[10,11],harvestBoost:.3,exportTax:.1,
 baht:{steps:[-.15,-.08,0,.08,.15],export:1,tourists:.5},
 ppp:{years:10},
 freight:{perUnit:.5,ban:.4},dealBoost:.3,dealYears:2,dealCost:20000000,
 green:{radius:6,homes:4,cost:5000},informal:{per:20,crime:2,mood:.05},renovate:{years:20,occupancy:.7,share:.3}};
export const finance={
 rentals:{
  market:{units:40,rent:3000,people:2000,radius:10},
  rowhouse:{units:4,rent:18000,people:800,radius:8},
  socialflat:{units:200,rent:3500,people:1500,radius:15},
  parking:{units:300,rent:40,hours:1.4,people:5,radius:6}
 } as Record<string,{units:number,rent:number,people:number,radius:number,hours?:number}>,
 rentMin:50,rentMax:150,rentSlope:.8,
 privateRent:[0,3000,6500,10000],flatRent:6000,burden:.3,burdenPenalty:20,burdenMonth:30,
 land:{park:.1,parkRange:5,dump:-.15,dumpRange:8,flood:-.1},
 sign:{fee:1200,billboard:3,beauty:10},law:{cost:5000000,level:3,max:3},
 budget:{depts:['safety','health','education','roads'],min:50,max:150,start:100,mood:.3,vote:40,month:9,
  parts:{safety:4,health:5,education:6,roads:2} as Record<string,number>},
 loans:{
  short:{level:1,term:365,min:[3,7],years:1},
  project:{level:3,term:3650,min:[2.5,5],years:10},
  bond:{level:5,term:1825,min:[2.5,4],years:5}
 } as Record<string,{level:number,term:number,min:number[],years:number}>,
 limitYears:3,emergencyRate:8,earlyFee:.01,minLoan:1000000,
 rating:['AAA','AA','A','B','CC','C'],ratingCuts:[85,70,55,40,25],
 climate:{base:2.5,steps:[-1,-.5,0,.5,1,1.5],demand:2}
}

export const sound={volume:.55,loopSeconds:3,near:14,busy:15,interval:12}
export const visual={treeClearance:2.15,glow:.19,nearCars:64,props:180,windows:24000,signs:2400,drops:1800,span:45,fall:360,roadCap:6000,shadow:1024,shadowRange:36,detail:43,haze:{clear:.011,dusk:.004,wet:.014,smog:.018,near:42,tint:.35},glass:{metalness:.85,roughness:.1,reflect:1.5,lift:.32},thumb:{size:144,at:[150,150]},cubes:60000,signature:{fine:24000,drums:12000,balls:12000,stacks:120,puffs:5,rise:.22},neon:6000,ads:600,adGlow:.55,transit:{trainSpeed:26,carGap:.47,cars:3,maxTrains:40,boats:[4,9,14],boatSpeed:[9,17],riverFrom:-112,riverTo:74,lane:3.2},night:{glass:.45,neon:1.6,neonFrom:.75,pool:.55,poolSize:1.5}}

// Generated by scripts/balance.mjs. Units and ranges follow each original column.

// ภาพรวมเกม · มุมมอง | 3 มิติสมจริง มุมกล้องแบบโดรน หมุน เอียง ซูมได้ตั้งแต่ระดับถนนถึงทั้งเมือง มีกลางวันกลางคืน
export const T1_มุมมอง_3 = {"ที่เลือกไว้":3} as const

// ภาพรวมเกม · เวลาในเกม | 1 ชั่วโมงในเกมเท่ากับ 1 วินาทีจริงที่ความเร็ว 1x หยุดได้ เล่นปกติที่ 3x เร่งได้ถึง 10x สร้างแล้วเสร็จทันที
export const T1_เวลาในเกม_4 = {"ที่เลือกไว้":[1,1,1,3,10]} as const

// ภาพรวมเกม · เวลาเล่นจนถึงระดับสูงสุด | ประมาณ 20 ชั่วโมง
export const T1_เวลาเล่นจนถึงระดับสูงสุด_6 = {"ที่เลือกไว้":20} as const

// ภาพรวมเกม · การเซฟ | เก็บในเครื่อง (localStorage) เซฟอัตโนมัติทุก 1 วันในเกม
export const T1_การเซฟ_7 = {"ที่เลือกไว้":1} as const

// การควบคุมบนคอมและมือถือ · ย้อนกลับ | Ctrl+Z ย้อนได้ 10 ครั้ง คืนเงินเต็ม | ปุ่มย้อนกลับ
export const T2_ย้อนกลับ_9 = {"คอม":10} as const

// การควบคุมบนคอมและมือถือ · ความเร็ว | Space หยุด ปุ่ม 1 2 3 เปลี่ยนความเร็ว | ปุ่มบนแถบด้านบน
export const T2_ความเร็ว_10 = {"คอม":[1,2,3]} as const

// ภาพและบรรยากาศ · 1. ถนนหน้าซุ้มประตูเยาวราช | ซุ้มจีนแดงทอง ตุ๊กตุ๊กป้ายทะเบียนเหลือง ขอบทางเท้าแดงขาว ธงชาติบนเสาไฟ รถเมล์แดงครีม แท็กซี่เหลืองเขียว ป้ายร้านภาษาไทย
export const T3_1_ถนนหน้าซุ้มประตูเยาวราช_1 = {"ภาพอ้างอิง":1} as const

// ภาพและบรรยากาศ · 2. มุมสูงสวนสาธารณะกลางเมือง | บึงน้ำสะท้อนแสง ต้นไม้หนาแน่น เส้นขอบฟ้าตึกสูงด้านหลัง
export const T3_2_มุมสูงสวนสาธารณะกลางเมือง_2 = {"ภาพอ้างอิง":2} as const

// ภาพและบรรยากาศ · 3. ย่านธุรกิจมุมสูง | ถนนใหญ่รถติดยาว รางรถไฟฟ้ายกระดับข้ามแยก จอบิลบอร์ดใหญ่ ตึกกระจกสูง
export const T3_3_ย่านธุรกิจมุมสูง_3 = {"ภาพอ้างอิง":3} as const

// ภาพและบรรยากาศ · 4. สถานีรถไฟฟ้า | หลังคาโค้งเงาโลหะ คนเดินบนชานชาลา บันไดเลื่อนลงถนน
export const T3_4_สถานีรถไฟฟ้า_4 = {"ภาพอ้างอิง":4} as const

// ภาพและบรรยากาศ · 5. ห้างใหญ่ติดรางรถไฟฟ้า | ขบวนรถไฟฟ้าสีขาววิ่งจริง รางแยกโค้ง ลานจอดรถเต็ม
export const T3_5_ห้างใหญ่ติดรางรถไฟฟ้า_5 = {"ภาพอ้างอิง":5} as const

// ภาพและบรรยากาศ · 6. ริมแม่น้ำยามเย็น | ฟ้าม่วงส้ม ตึกแฝดเปิดไฟสีทอง น้ำพุแสงสีหน้าห้าง นกบินผ่าน
export const T3_6_ริมแม่น้ำยามเย็น_6 = {"ภาพอ้างอิง":6} as const

// ภาพและบรรยากาศ · 7. ร้านสะดวกซื้อกลางคืน | ไฟขาวสว่าง มอเตอร์ไซค์จอดเรียง รถเข็นร่มเขียวเหลือง แอร์บนผนัง สายไฟระโยงระยาง
export const T3_7_ร้านสะดวกซื้อกลางคืน_7 = {"ภาพอ้างอิง":7} as const

// บทเรียนจากเกมสร้างเมืองดังๆ · SimCity 2000 และ SimCity 4 | แถบความต้องการ RCI บอกชัดว่าเมืองอยากได้โซนแบบไหน มีที่ปรึกษาแต่ละด้าน มีภัยพิบัติ | แถบความต้องการ 5 แบบ (อยู่อาศัย พาณิชย์ สำนักงาน อุตสาหกรรม เกษตร) กับที่ปรึกษาที่พูดภาษาคนธรรมดา
export const T4_SimCity_2000_และ_SimCity_4_1 = {"เกม":[2000,4],"สิ่งที่เราเอามาใช้":5} as const

// บทเรียนจากเกมสร้างเมืองดังๆ · Cities: Skylines (2015) | รถวิ่งทีละคันจริง ตั้งนโยบายรายเขตได้ ปลดล็อกของใหม่ตามจำนวนประชากร มีฟีดโซเชียลของพลเมือง | จราจรทีละคันแบบเบาๆ นโยบายรายเขต ระบบปลดล็อกตามประชากร และแอปร้องเรียนแทนฟีดโซเชียล
export const T4_Cities_Skylines_2015__2 = {"เกม":2015} as const

// บทเรียนจากเกมสร้างเมืองดังๆ · Cities: Skylines II (2023) | ระบบเศรษฐกิจละเอียดแต่ตัวเลขแกว่งจนผู้เล่นงง ผู้พัฒนาต้องยกเครื่องและตัดเงินอุดหนุนจากรัฐบาลออก เพราะเงินก้อนนั้นทำให้การตัดสินใจของผู้เล่นไม่มีผล ([Paradox](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/dev-diary-economy-part-one), [GamesRadar](https://gamesradar.com/cities-skylines-2-review)) ผู้รีวิวยังบ่นว่าเมืองใหญ่แล้วไม่มีอะไรให้ทำ ([Wccftech](https://wccftech.com/review/cities-skylines-ii-simcity-curse)) | ทุกบาทที่เข้าออกมีหน้าจอบอกที่มา เงินช่วยจากรัฐบาลกลางมีเงื่อนไขและหมดไปเมื่อเมืองโต และเพิ่มปัญหาใหม่ทุกครั้งที่เมืองขึ้นระดับ
export const T4_Cities_Skylines_II_2023__3 = {"เกม":2023} as const

// บทเรียนจากเกมสร้างเมืองดังๆ · Tropico | ประชาชนแบ่งเป็นกลุ่มที่อยากได้ของไม่เหมือนกัน คลิกดูความคิดของคนทีละคนได้ มีเลือกตั้ง | กลุ่มประชาชนแบบกรุงเทพฯ (มนุษย์เงินเดือน แม่ค้า วินมอเตอร์ไซค์ นักศึกษา ผู้สูงอายุ นักท่องเที่ยว) กับคะแนนนิยมผู้ว่าฯ ทุก 4 ปีในเกม
export const T4_Tropico_4 = {"สิ่งที่เราเอามาใช้":4} as const

// บทเรียนจากเกมสร้างเมืองดังๆ · Anno 1800 | บ้านเลื่อนขั้นเมื่อคนในบ้านได้ของที่ต้องการครบ | ที่อยู่อาศัยอัปเกรดเป็นขั้น (บ้านไม้ริมคลอง ไปตึกแถว ทาวน์เฮาส์ คอนโด) เมื่อได้บริการครบ
export const T4_Anno_1800_6 = {"เกม":1800} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ประชากรตามทะเบียน | 5,422,568 คน ณ 31 ธ.ค. 2568 ([ประชาชาติ](https://www.prachachat.net/general/news-1984243)) | เป้าประชากรของระดับสูงสุด 5 ล้านคน
export const T5_ประชากรตามทะเบียน_1 = {"ตัวเลขจริง":[5422568,31,2568],"ใช้ในเกมอย่างไร":5} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ประชากรแฝง | ทั้งประเทศ 9.25 ล้านคน กระจุกที่กรุงเทพฯ มากที่สุด ([The Standard](https://thestandard.co/bangkok-floating-population-rights/)) | คนจากนอกเมืองเข้ามาทำงานตอนกลางวัน ใช้ถนนและบริการแต่ไม่เสียภาษีที่ดินในเมือง
export const T5_ประชากรแฝง_2 = {"ตัวเลขจริง":9.25} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · เกิดน้อยกว่าตาย | ปี 2568 เกิด 45,685 คน ตาย 48,869 คน ([ไทยรัฐ](https://www.thairath.co.th/scoop/infographic/2944374)) | สัดส่วนผู้สูงอายุเพิ่มทุกปี ต้องมีศูนย์ผู้สูงอายุและโรงพยาบาลมากขึ้น
export const T5_เกิดน้อยกว่าตาย_3 = {"ตัวเลขจริง":[2568,45685,48869]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · งบประมาณเมือง | ปี 2569 กว่า 92,000 ล้านบาท ([The Standard](https://thestandard.co/bma-budget-2569-approval/)) | ใช้เทียบรายได้และรายจ่ายต่อหัวของเมืองในเกม
export const T5_งบประมาณเมือง_4 = {"ตัวเลขจริง":[2569,92000]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ค่าแรงขั้นต่ำ | 400 บาทต่อวัน ตั้งแต่ 1 ก.ค. 2568 ([กรุงเทพธุรกิจ](https://www.bangkokbiznews.com/business/economic/1187433)) | รายได้ของกลุ่มรายได้น้อยในเกม ราว 10,400 บาทต่อเดือน
export const T5_ค่าแรงขั้นต่ำ_5 = {"ตัวเลขจริง":[400,1,2568],"ใช้ในเกมอย่างไร":10400} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · VAT | 7% รวมภาษีท้องถิ่น ขยายถึง 30 ก.ย. 2570 ([กรุงเทพธุรกิจ](https://www.bangkokbiznews.com/news/news-update/1244976)) | ค่าตั้งต้นของภาษีการค้าในเกม
export const T5_VAT_6 = {"ตัวเลขจริง":[7,30,2570]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ภาษีที่ดินและสิ่งปลูกสร้าง | ปี 2569 เก็บเต็มอัตรา ที่อยู่อาศัย 0.02 ถึง 0.1% พาณิชย์ 0.3 ถึง 0.7% เกษตร 0.01 ถึง 0.1% ที่รกร้างเริ่ม 0.3% และเพิ่มทุก 3 ปีถ้ายังปล่อยร้าง ([Sanook](https://www.sanook.com/news/9865882/)) | ภาษีรายปีที่เก็บทุกเดือนเมษายนในเกม ที่ดินที่ปล่อยร้างโดนภาษีเพิ่ม
export const T5_ภาษีที่ดินและสิ่งปลูกสร้าง_7 = {"ตัวเลขจริง":[2569,0.02,0.1,0.3,0.7,0.01,0.1,0.3,3]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ภาษีโรงแรม | กทม. ยังไม่มีอำนาจเก็บ มีข้อเสนอเก็บ 3% ของค่าห้อง คาดว่าได้ราว 1,000 ล้านบาทต่อปี ส่วนต่างจังหวัดเก็บได้แล้ว ([RegFollower](https://regfollower.com/thailand-bangkok-considers-3-tax-on-hotel-accommodation-charges/), [Thai Examiner](https://www.thaiexaminer.com/?p=86396)) | ภาษีโรงแรมล็อกไว้ตอนต้นเกม ต้องผลักดันกฎหมายก่อนจึงตั้งอัตรา 0 ถึง 3% ได้
export const T5_ภาษีโรงแรม_8 = {"ตัวเลขจริง":[3,1000],"ใช้ในเกมอย่างไร":[0,3]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · รถไฟฟ้า | เปิดแล้ว 279.84 กม. จากแผน 33 เส้นทาง 553.41 กม. มีสายสีเขียว น้ำเงิน ม่วง แดง เหลือง ชมพู ทอง และแอร์พอร์ตลิงก์ ([กรุงเทพธุรกิจ](https://www.bangkokbiznews.com/economics/1219211)) | สายรถไฟฟ้าในเกมใช้สีตามของจริง สร้างเพิ่มได้ทีละช่วง
export const T5_รถไฟฟ้า_9 = {"ตัวเลขจริง":[279.84,33,553.41]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ระบบระบายน้ำ | แผนปี 2569 รับฝนได้ 104 มม. ต่อวัน (ฝนหนัก 76 มม. ต่อชั่วโมง ราว 3 ชั่วโมง) มีอุโมงค์ยักษ์ 5 แห่ง ระบายรวม 255 ลบ.ม. ต่อวินาที ([Thai PBS](https://www.thaipbs.or.th/news/content/558901)) | แต่ละเขตมีค่าความจุระบายน้ำ ฝนเกินค่านี้แล้วน้ำท่วมขัง
export const T5_ระบบระบายน้ำ_10 = {"ตัวเลขจริง":[2569,104,76,3,5,255]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · เรื่องร้องเรียน | Traffy Fondue มีเรื่องสะสม 1,229,503 เรื่อง แก้เสร็จ 81% ณ 4 มี.ค. 2569 ([The Standard](https://thestandard.co/bma-traffy-fondue-problems/)) ห้าอันดับแรกเมื่อปี 2566 คือ ถนน ทางเท้า น้ำท่วม แสงสว่าง ความปลอดภัย ([ฐานเศรษฐกิจ](https://www.thansettakij.com/news/general-news/555281)) | หมวดเรื่องร้องเรียนในเกมเรียงตามนี้ และวัดผลงานผู้เล่นด้วยอัตราแก้เสร็จ
export const T5_เรื่องร้องเรียน_11 = {"ตัวเลขจริง":[1229503,81,4,2569,2566]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · ตำรวจ | ตำรวจนครบาลมี 88 สน. ([PPTV](https://www.pptvhd36.com/news/%E0%B8%AA%E0%B8%B1%E0%B8%87%E0%B8%84%E0%B8%A1/276319)) | ตัวเทียบ 1 สน. ต่อคนราว 60,000 คน
export const T5_ตำรวจ_12 = {"ตัวเลขจริง":88,"ใช้ในเกมอย่างไร":[1,60000]} as const

// ข้อมูลจริงของกรุงเทพฯ ที่ใช้ในเกม · นักท่องเที่ยว | ต่างชาติ 30.3 ล้านคนในปี 2568 มากที่สุดในโลก เพราะอาหาร ชีวิตกลางคืน และวีซ่าที่เข้าง่าย ([Nation](https://www.nationthailand.com/news/tourism/40059986)) | เป้าของระดับ "มหานครโลก"
export const T5_นักท่องเที่ยว_13 = {"ตัวเลขจริง":[30.3,2568]} as const

// เลือกจุดเริ่มต้น (เล่นซ้ำได้ไม่เบื่อ) · ริมแม่น้ำ (พระนคร) | วัดเก่า 1 แห่ง ท่าเรือ ตลาดริมน้ำ | นักท่องเที่ยวมาเร็ว ที่ดินแพง | ปกติ
export const T6_ริมแม่น้ำ_พระนคร__1 = {"ของที่มีอยู่แล้ว":1} as const

// เลือกจุดเริ่มต้น (เล่นซ้ำได้ไม่เบื่อ) · ชานเมือง (ลาดกระบัง) | นาข้าว ถนนสายหลักไปต่างจังหวัด | เกษตรได้ผลผลิตเพิ่ม 20% ที่ดินถูก | ง่าย
export const T6_ชานเมือง_ลาดกระบัง__2 = {"โบนัส":20} as const

// ระดับความยาก · ง่าย | 200 ล้านบาท | 50 ล้านบาท ดอกเบี้ย 2% ต่อปี | น้อย
export const T7_ง่าย_1 = {"เงินเริ่ม":200,"เงินกู้ได้":[50,2]} as const

// ระดับความยาก · ปกติ | 100 ล้านบาท | 30 ล้านบาท ดอกเบี้ย 3% ต่อปี | ปกติ
export const T7_ปกติ_2 = {"เงินเริ่ม":100,"เงินกู้ได้":[30,3]} as const

// ระดับความยาก · ยาก | 40 ล้านบาท และหนี้เดิม 10 ล้านบาท | 20 ล้านบาท ดอกเบี้ย 5% ต่อปี | บ่อย
export const T7_ยาก_3 = {"เงินเริ่ม":[40,10],"เงินกู้ได้":[20,5]} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ถนนซอย 2 เลน 60 ช่อง | 250,000 บาทต่อช่อง | 15 ล้านบาท
export const T8_ถนนซอย_2_เลน_60_ช่อง_1 = {"รายการ":[2,60],"ราคา":250000,"รวม":15} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ต่อไฟฟ้าจากการไฟฟ้า | 5 ล้านบาท | 5 ล้านบาท
export const T8_ต่อไฟฟ้าจากการไฟฟ้า_2 = {"ราคา":5,"รวม":5} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ต่อประปาและวางท่อ | 6 ล้านบาท | 6 ล้านบาท
export const T8_ต่อประปาและวางท่อ_3 = {"ราคา":6,"รวม":6} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ป้อมตำรวจ | 3 ล้านบาท | 3 ล้านบาท
export const T8_ป้อมตำรวจ_4 = {"ราคา":3,"รวม":3} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · จุดดับเพลิงย่อย | 4 ล้านบาท | 4 ล้านบาท
export const T8_จุดดับเพลิงย่อย_5 = {"ราคา":4,"รวม":4} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ศูนย์บริการสาธารณสุข | 5 ล้านบาท | 5 ล้านบาท
export const T8_ศูนย์บริการสาธารณสุข_6 = {"ราคา":5,"รวม":5} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · ไฟจราจร 2 แยก | 1.5 ล้านบาทต่อแยก | 3 ล้านบาท
export const T8_ไฟจราจร_2_แยก_7 = {"รายการ":2,"ราคา":1.5,"รวม":3} as const

// งบ 50 ล้านบาทแรกใช้อะไรได้บ้าง (โหมดปกติ) · เงินสำรอง |  | 9 ล้านบาท
export const T8_เงินสำรอง_8 = {"รวม":9} as const

// ความเร็วเวลาและจังหวะเงิน · 1x | 2.5 วัน | 12 นาที | 2.4 ชั่วโมง | ดูรถติดช่วงเร่งด่วน ตั้งรอบไฟแดง
export const T9_1x_1 = {"ความเร็ว":1,"1 นาทีจริง":2.5,"1 เดือนในเกม":12,"1 ปีในเกม":2.4} as const

// ความเร็วเวลาและจังหวะเงิน · 3x (ค่าเริ่มต้น) | 7.5 วัน | 4 นาที | 48 นาที | เล่นปกติ
export const T9_3x_ค่าเริ่มต้น__2 = {"ความเร็ว":3,"1 นาทีจริง":7.5,"1 เดือนในเกม":4,"1 ปีในเกม":48} as const

// ความเร็วเวลาและจังหวะเงิน · 10x | 25 วัน | 1.2 นาที | 15 นาที | รอเงิน รอเมืองโต
export const T9_10x_3 = {"ความเร็ว":10,"1 นาทีจริง":25,"1 เดือนในเกม":1.2,"1 ปีในเกม":15} as const

// รายรับ · ภาษีรายได้และการค้า | เก็บรายวันจากรายได้คนและยอดขายธุรกิจในแต่ละโซน | อัตรารายโซน 0 ถึง 15% ค่าตั้งต้น 7% | เริ่มเกม
export const T10_ภาษีรายได้และการค้า_1 = {"ผู้เล่นปรับได้":[0,15,7]} as const

// รายรับ · ภาษีที่ดินและสิ่งปลูกสร้าง | มูลค่าทรัพย์สิน x อัตรา เก็บปีละครั้งทุกเมษายนในเกม | อยู่อาศัย 0 ถึง 0.3% เกษตร 0 ถึง 0.15% พาณิชย์ 0 ถึง 1.2% ที่รกร้างเริ่ม 0.3% บวกเพิ่มทุก 3 ปีที่ยังร้าง สูงสุด 3% | เริ่มเกม
export const T10_ภาษีที่ดินและสิ่งปลูกสร้าง_2 = {"ผู้เล่นปรับได้":[0,0.3,0,0.15,0,1.2,0.3,3,3]} as const

// รายรับ · ภาษีโรงแรม | % ของค่าห้องโรงแรม รีสอร์ต บังกะโล โฮสเทล | 0 ถึง 3% เกิน 2% อัตราเข้าพักลด | ผ่าน "ร่างกฎหมายเพิ่มอำนาจเก็บภาษี" ที่ระดับอำเภอ
export const T10_ภาษีโรงแรม_4 = {"ผู้เล่นปรับได้":[0,3,2]} as const

// รายรับ · เงินจากรัฐบาลกลาง | จ่ายครั้งเดียวเมื่อสำเร็จภารกิจ เช่น เปิดรถไฟฟ้าสายแรกได้ 200 ล้านบาท | ไม่ได้ | ตามภารกิจ
export const T10_เงินจากรัฐบาลกลาง_10 = {"วิธีคิดในเกม":200} as const

// รายรับ · ให้เช่าที่ดินระยะยาว | ให้นักลงทุนเช่าที่ดินเมือง 30 ปี รับเงินก้อนแรกและค่าเช่ารายปี | เลือกแปลงและราคา | ระดับอำเภอ
export const T10_ให้เช่าที่ดินระยะยาว_11 = {"วิธีคิดในเกม":30} as const

// ทรัพย์สินที่เมืองให้เช่า · ตลาดสด 40 แผง | 8 ล้านบาท | 3,000 บาทต่อแผงต่อเดือน | ราว 18% | มีคนอยู่ในรัศมี 10 ช่องอย่างน้อย 2,000 คน
export const T11_ตลาดสด_40_แผง_1 = {"ทรัพย์สิน":40,"ราคาสร้าง":8,"ค่าเช่าเมื่อเต็ม":3000,"ผลตอบแทนต่อปี":18,"สิ่งที่ทำให้มีคนเช่า":[10,2000]} as const

// ทรัพย์สินที่เมืองให้เช่า · บังกะโลริมหาด 10 หลัง | 15 ล้านบาท | 1,500 บาทต่อคืน เข้าพัก 60% | ราว 21% แต่ขึ้นลงตามฤดู | หาดสะอาด น้ำทะเลใส มีร้านอาหารทะเลใกล้ๆ
export const T11_บังกะโลริมหาด_10_หลัง_2 = {"ทรัพย์สิน":10,"ราคาสร้าง":15,"ค่าเช่าเมื่อเต็ม":[1500,60],"ผลตอบแทนต่อปี":21} as const

// ทรัพย์สินที่เมืองให้เช่า · ที่จอดรถหลายชั้น 300 คัน | 60 ล้านบาท | 40 บาทต่อชั่วโมง | ราว 10% | อยู่ใกล้ห้างหรือออฟฟิศ รถติดน้อย
export const T11_ที่จอดรถหลายชั้น_300_คัน_3 = {"ทรัพย์สิน":300,"ราคาสร้าง":60,"ค่าเช่าเมื่อเต็ม":40,"ผลตอบแทนต่อปี":10} as const

// ทรัพย์สินที่เมืองให้เช่า · คอนโดให้เช่าระดับกลาง 300 ห้อง | 400 ล้านบาท | 12,000 บาทต่อห้องต่อเดือน | ราว 10% | เดินถึงสถานีรถไฟฟ้า
export const T11_คอนโดให้เช่าระดับกลาง_300_ห้อง_4 = {"ทรัพย์สิน":300,"ราคาสร้าง":400,"ค่าเช่าเมื่อเต็ม":12000,"ผลตอบแทนต่อปี":10} as const

// ทรัพย์สินที่เมืองให้เช่า · ตึกแถว 4 คูหา | 12 ล้านบาท | 18,000 บาทต่อคูหาต่อเดือน | ราว 7% | ติดถนนใหญ่ คนเดินผ่านมาก
export const T11_ตึกแถว_4_คูหา_5 = {"ทรัพย์สิน":4,"ราคาสร้าง":12,"ค่าเช่าเมื่อเต็ม":18000,"ผลตอบแทนต่อปี":7} as const

// ทรัพย์สินที่เมืองให้เช่า · คอนโดเคหะ 200 ห้อง | 150 ล้านบาท | 3,500 บาทต่อห้องต่อเดือน | ราว 5.6% | ผลตอบแทนต่ำ แต่กลุ่มรายได้น้อยมีความสุขขึ้นมาก
export const T11_คอนโดเคหะ_200_ห้อง_6 = {"ทรัพย์สิน":200,"ราคาสร้าง":150,"ค่าเช่าเมื่อเต็ม":3500,"ผลตอบแทนต่อปี":5.6} as const

// ธนาคารและเงินกู้ · เงินกู้ระยะสั้น | 1 ปี | 3 ถึง 7% | เสริมสภาพคล่อง ช่วงรอภาษีที่ดินเดือนเมษายน | เริ่มเกม
export const T12_เงินกู้ระยะสั้น_1 = {"ระยะเวลา":1,"ดอกเบี้ยต่อปี":[3,7]} as const

// ธนาคารและเงินกู้ · เงินกู้โครงการ | 10 ถึง 20 ปี | 2.5 ถึง 5% | รถไฟฟ้า ทางด่วน อุโมงค์ระบายน้ำ โรงพยาบาลใหญ่ | อำเภอ
export const T12_เงินกู้โครงการ_2 = {"ระยะเวลา":[10,20],"ดอกเบี้ยต่อปี":[2.5,5]} as const

// ธนาคารและเงินกู้ · พันธบัตรเมือง | 5 หรือ 10 ปี | 2.5 ถึง 4% | ขายให้ประชาชนและนักลงทุน ได้เงินก้อนใหญ่ จ่ายดอกเบี้ยทุกปี | นคร
export const T12_พันธบัตรเมือง_3 = {"ระยะเวลา":[5,10],"ดอกเบี้ยต่อปี":[2.5,4]} as const

// ธนาคารและเงินกู้ · เงินกู้ฉุกเฉินจากรัฐบาลกลาง | 3 ปี | 8% | ใช้อัตโนมัติเมื่อเงินสดติดลบ 3 เดือน | เสมอ
export const T12_เงินกู้ฉุกเฉินจากรัฐบาลกลาง_4 = {"ระยะเวลา":3,"ดอกเบี้ยต่อปี":8,"ใช้ทำอะไร":3} as const

// โซน อาคาร และอสังหาริมทรัพย์ · พาณิชย์ | ฟ้า | ร้านโชห่วย ร้าน 24 ชม. ร้านอาหาร ตลาดนัด คอมมูนิตี้มอลล์ ห้างใหญ่
export const T14_พาณิชย์_2 = {"ตัวอย่างอาคาร":24} as const

// ที่อยู่อาศัย · บ้านไม้ริมคลอง | 1x1 | 4 | น้ำ ไฟ ถนน
export const T15_บ้านไม้ริมคลอง_1 = {"ขนาด (ช่อง)":[1,1],"คนอยู่":4} as const

// ที่อยู่อาศัย · ทาวน์เฮาส์ | 1x1 | 5 | ร้านค้าในรัศมี 6 ช่อง
export const T15_ทาวน์เฮาส์_2 = {"ขนาด (ช่อง)":[1,1],"คนอยู่":5,"ต้องมีก่อนเลื่อนขั้น":6} as const

// ที่อยู่อาศัย · ตึกแถว (ชั้นล่างเป็นร้าน) | 1x1 | 8 คน และร้าน 1 ร้าน | ติดถนน 4 เลน คนเดินผ่านมาก
export const T15_ตึกแถว_ชั้นล่างเป็นร้าน__3 = {"ขนาด (ช่อง)":[1,1],"คนอยู่":[8,1],"ต้องมีก่อนเลื่อนขั้น":4} as const

// ที่อยู่อาศัย · อพาร์ตเมนต์ 5 ชั้น | 2x2 | 120 | โรงเรียน ศูนย์สาธารณสุข ป้อมตำรวจ
export const T15_อพาร์ตเมนต์_5_ชั้น_4 = {"อาคาร":5,"ขนาด (ช่อง)":[2,2],"คนอยู่":120} as const

// ที่อยู่อาศัย · คอนโด 8 ชั้น | 2x2 | 300 | ป้ายรถเมล์ใกล้ สวนสาธารณะ
export const T15_คอนโด_8_ชั้น_5 = {"อาคาร":8,"ขนาด (ช่อง)":[2,2],"คนอยู่":300} as const

// ที่อยู่อาศัย · คอนโดสูง 40 ชั้น | 3x3 | 1,200 | สถานีรถไฟฟ้าในรัศมี 500 เมตร (25 ช่อง)
export const T15_คอนโดสูง_40_ชั้น_6 = {"อาคาร":40,"ขนาด (ช่อง)":[3,3],"คนอยู่":1200,"ต้องมีก่อนเลื่อนขั้น":[500,25]} as const

// ที่อยู่อาศัย · คอนโดหรูริมแม่น้ำหรือริมหาด | 3x3 | 600 (รายได้สูง) | วิวน้ำ ราคาที่ดินสูง ไม่มีโรงงานใกล้
export const T15_คอนโดหรูริมแม่น้ำหรือริมหาด_7 = {"ขนาด (ช่อง)":[3,3],"คนอยู่":600} as const

// ที่พักนักท่องเที่ยว · โฮสเทล | 1x1 | 30 เตียง | 400 บาทต่อเตียง | ทุกที่ ชอบย่านเก่าและถนนคนเดิน
export const T16_โฮสเทล_1 = {"ขนาด (ช่อง)":[1,1],"ห้อง":30,"ราคาเฉลี่ยต่อคืน":400} as const

// ที่พักนักท่องเที่ยว · เกสต์เฮาส์ | 1x1 | 20 | 900 บาท | ใกล้แหล่งท่องเที่ยว
export const T16_เกสต์เฮาส์_2 = {"ขนาด (ช่อง)":[1,1],"ห้อง":20,"ราคาเฉลี่ยต่อคืน":900} as const

// ที่พักนักท่องเที่ยว · โรงแรม 3 ดาว | 2x2 | 120 | 1,500 บาท | ใกล้รถไฟฟ้าหรือห้าง
export const T16_โรงแรม_3_ดาว_3 = {"ที่พัก":3,"ขนาด (ช่อง)":[2,2],"ห้อง":120,"ราคาเฉลี่ยต่อคืน":1500} as const

// ที่พักนักท่องเที่ยว · โรงแรม 5 ดาว | 3x3 | 300 | 6,000 บาท | ริมแม่น้ำ ย่านธุรกิจ
export const T16_โรงแรม_5_ดาว_4 = {"ที่พัก":5,"ขนาด (ช่อง)":[3,3],"ห้อง":300,"ราคาเฉลี่ยต่อคืน":6000} as const

// ที่พักนักท่องเที่ยว · บังกะโลริมหาด | 1x1 | 2 หลัง | 1,500 บาท | ช่องที่ติดหาด
export const T16_บังกะโลริมหาด_5 = {"ขนาด (ช่อง)":[1,1],"ห้อง":2,"ราคาเฉลี่ยต่อคืน":1500} as const

// ที่พักนักท่องเที่ยว · รีสอร์ตริมหาด | 4x4 | 80 | 4,500 บาท | ติดหาด น้ำทะเลสะอาด
export const T16_รีสอร์ตริมหาด_6 = {"ขนาด (ช่อง)":[4,4],"ห้อง":80,"ราคาเฉลี่ยต่อคืน":4500} as const

// ที่พักนักท่องเที่ยว · พูลวิลล่าบนเกาะ | 2x2 | 10 หลัง | 12,000 บาท | เกาะเทียน มีท่าเรือ
export const T16_พูลวิลล่าบนเกาะ_7 = {"ขนาด (ช่อง)":[2,2],"ห้อง":10,"ราคาเฉลี่ยต่อคืน":12000} as const

// เกษตรกรรมและอุตสาหกรรม · อาหารแปรรูป | ข้าว ผัก อาหารทะเล | โรงงานอาหาร | ร้าน 24 ชม. ห้าง
export const T17_อาหารแปรรูป_5 = {"ปลายทาง":24} as const

// สาธารณูปโภค · ไฟฟ้า | ซื้อไฟจากการไฟฟ้า, โซลาร์ฟาร์ม 30 ล้านบาท, โรงไฟฟ้าก๊าซ 900 ล้านบาท | ซื้อไฟง่ายแต่แพงเมื่อเมืองใหญ่ โซลาร์ผลิตได้เฉพาะกลางวัน โรงไฟฟ้าก๊าซถูกแต่มีมลพิษ
export const T18_ไฟฟ้า_1 = {"ตัวเลือก":[30,900]} as const

// สาธารณูปโภค · น้ำประปา | ซื้อจากการประปา, โรงผลิตน้ำประปา 120 ล้านบาท | ท่อเก่าเกิน 30 ปีในเกมรั่ว ต้องเปลี่ยน
export const T18_น้ำประปา_3 = {"ตัวเลือก":120,"ข้อดีข้อเสีย":30} as const

// สาธารณูปโภค · น้ำเสีย | โรงบำบัดน้ำเสีย 200 ล้านบาท | ไม่บำบัดแล้วคลองเน่า ทะเลสกปรก นักท่องเที่ยวริมหาดลด
export const T18_น้ำเสีย_4 = {"ตัวเลือก":200} as const

// สาธารณูปโภค · ระบายน้ำ | ท่อระบายน้ำ, สถานีสูบน้ำ, แก้มลิง, คันกั้นน้ำริมแม่น้ำ, อุโมงค์ระบายน้ำยักษ์ 3,000 ล้านบาท | แต่ละเขตเริ่มรับฝนได้ 60 มม. ต่อชั่วโมง อัปเกรดได้ถึงราว 100 มม. แก้มลิงเป็นสวนสาธารณะไปด้วย
export const T18_ระบายน้ำ_6 = {"ตัวเลือก":3000,"ข้อดีข้อเสีย":[60,100]} as const

// สาธารณูปโภค · อินเทอร์เน็ต | เสาสัญญาณ 5G, ไฟเบอร์ | ต้องมีก่อนออฟฟิศไฮเทคจะมา
export const T18_อินเทอร์เน็ต_7 = {"ตัวเลือก":5} as const

// บริการสาธารณะ · ตำรวจ | ป้อมตำรวจ (3 ล้าน, 60,000) | 8 ช่อง | เริ่มเกม
export const T19_ตำรวจ_1 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[3,60000],"รัศมี":8} as const

// บริการสาธารณะ · ตำรวจ | สถานีตำรวจ สน. (40 ล้าน, 600,000) มีห้องขัง | 24 ช่อง | อำเภอ
export const T19_ตำรวจ_2 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[40,600000],"รัศมี":24} as const

// บริการสาธารณะ · ตำรวจ | กองบัญชาการตำรวจนครบาล (300 ล้าน, 4 ล้าน) | ทั้งเมือง ตำรวจทุกที่ทำงานดีขึ้น 20% | นคร
export const T19_ตำรวจ_3 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[300,4],"รัศมี":20} as const

// บริการสาธารณะ · ตำรวจท่องเที่ยว | จุดบริการนักท่องเที่ยว (5 ล้าน, 80,000) | 10 ช่อง ลดการโกงนักท่องเที่ยว | เมือง
export const T19_ตำรวจท่องเที่ยว_4 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[5,80000],"รัศมี":10} as const

// บริการสาธารณะ · ดับเพลิง | จุดดับเพลิงย่อย (4 ล้าน, 70,000), สถานีดับเพลิง (35 ล้าน, 500,000) | 10 และ 25 ช่อง | เริ่มเกม และอำเภอ
export const T19_ดับเพลิง_5 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[4,70000,35,500000],"รัศมี":[10,25]} as const

// บริการสาธารณะ · สาธารณสุข | ศูนย์บริการสาธารณสุข (5 ล้าน, 100,000) | 10 ช่อง | เริ่มเกม
export const T19_สาธารณสุข_6 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[5,100000],"รัศมี":10} as const

// บริการสาธารณะ · สาธารณสุข | โรงพยาบาลเขต (150 ล้าน, 2.5 ล้าน) | 30 ช่อง | อำเภอ
export const T19_สาธารณสุข_7 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[150,2.5],"รัศมี":30} as const

// บริการสาธารณะ · สาธารณสุข | ศูนย์การแพทย์ (1,500 ล้าน, 20 ล้าน) | ทั้งเมือง ดึงนักท่องเที่ยวเชิงการแพทย์ | นคร
export const T19_สาธารณสุข_8 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[1500,20]} as const

// บริการสาธารณะ · การศึกษา | ศูนย์เด็กเล็ก (3 ล้าน), โรงเรียนประถม (20 ล้าน), มัธยม (60 ล้าน), มหาวิทยาลัย (800 ล้าน) | 8 ถึง 40 ช่อง | ตำบลถึงเมือง
export const T19_การศึกษา_9 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[3,20,60,800],"รัศมี":[8,40]} as const

// บริการสาธารณะ · ผู้สูงอายุ | ศูนย์ผู้สูงอายุ (15 ล้าน, 250,000) | 15 ช่อง | อำเภอ
export const T19_ผู้สูงอายุ_10 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[15,250000],"รัศมี":15} as const

// บริการสาธารณะ · สวน | สวนหย่อม (1 ล้าน), สวนสาธารณะใหญ่ (30 ล้าน) | 5 และ 20 ช่อง | เริ่มเกม
export const T19_สวน_11 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":[1,30],"รัศมี":[5,20]} as const

// บริการสาธารณะ · กล้อง CCTV | ต่อจุด (200,000) | 4 ช่อง ลดอาชญากรรมกลางคืน | ตำบล
export const T19_กล้อง_CCTV_13 = {"อาคาร (ราคา, ค่าบำรุงต่อเดือน)":200000,"รัศมี":4} as const

// อาชญากรรมและกระบวนการยุติธรรม · ศูนย์ยุติธรรมชุมชน | 5 ล้านบาท | ไกล่เกลี่ยข้อพิพาทเล็กๆ ลดคดีเข้าศาล | ตำบล
export const T20_ศูนย์ยุติธรรมชุมชน_1 = {"ราคา":5} as const

// อาชญากรรมและกระบวนการยุติธรรม · ศาลแขวง | เมืองออกค่าที่ดิน 40 ล้านบาท รัฐบาลกลางสร้างให้ | คดีเล็ก รับได้ 300 คดีต่อเดือน | อำเภอ
export const T20_ศาลแขวง_2 = {"ราคา":40,"หน้าที่":300} as const

// อาชญากรรมและกระบวนการยุติธรรม · ศาลอาญา | เมืองออกค่าที่ดิน 150 ล้านบาท | คดีใหญ่ทั้งเมือง | นคร
export const T20_ศาลอาญา_3 = {"ราคา":150} as const

// อาชญากรรมและกระบวนการยุติธรรม · สำนักงานคุมประพฤติ | 10 ล้านบาท | ดูแลผู้ทำผิดคดีเล็กในชุมชน ลดคนเข้าเรือนจำ | อำเภอ
export const T20_สำนักงานคุมประพฤติ_4 = {"ราคา":10} as const

// อาชญากรรมและกระบวนการยุติธรรม · เรือนจำ | เมืองร่วมจ่าย 200 ล้านบาท | ความจุ 2,000 คน ต้องอยู่ห่างที่อยู่อาศัย | เมือง
export const T20_เรือนจำ_5 = {"ราคา":200,"หน้าที่":2000} as const

// อาชญากรรมและกระบวนการยุติธรรม · ศูนย์ฝึกอาชีพผู้พ้นโทษ | 10 ล้านบาท | ลดการทำผิดซ้ำ | เมือง
export const T20_ศูนย์ฝึกอาชีพผู้พ้นโทษ_6 = {"ราคา":10} as const

// อาชญากรรมและกระบวนการยุติธรรม · ศูนย์เยาวชนและลานกีฬา | 8 ล้านบาท | ให้วัยรุ่นมีที่ไป ลดอาชญากรรมในรัศมี 15 ช่อง | ตำบล
export const T20_ศูนย์เยาวชนและลานกีฬา_7 = {"ราคา":8,"หน้าที่":15} as const

// ถนน · ซอยแคบ 1 เลน | 400 | 120,000 บาท | รถสวนกันยาก ซอยตันได้
export const T21_ซอยแคบ_1_เลน_1 = {"ประเภท":1,"รับรถได้ต่อชั่วโมง":400,"ราคาต่อช่อง":120000} as const

// ถนน · ถนน 2 เลน | 1,200 | 250,000 บาท | ถนนพื้นฐาน
export const T21_ถนน_2_เลน_2 = {"ประเภท":2,"รับรถได้ต่อชั่วโมง":1200,"ราคาต่อช่อง":250000} as const

// ถนน · ถนน 4 เลน มีเกาะกลาง | 3,000 | 600,000 บาท | เลี้ยวขวาได้เฉพาะจุดกลับรถ
export const T21_ถนน_4_เลน_มีเกาะกลาง_3 = {"ประเภท":4,"รับรถได้ต่อชั่วโมง":3000,"ราคาต่อช่อง":600000} as const

// ถนน · ถนน 6 เลน ทางเท้ากว้าง | 5,000 | 1.2 ล้านบาท | ต้องมีสะพานลอยหรือทางม้าลาย
export const T21_ถนน_6_เลน_ทางเท้ากว้าง_4 = {"ประเภท":6,"รับรถได้ต่อชั่วโมง":5000,"ราคาต่อช่อง":1.2} as const

// ถนน · ทางด่วนยกระดับ | 8,000 | 8 ล้านบาท | เก็บค่าผ่านทางได้ ใต้ทางด่วนให้เช่าได้
export const T21_ทางด่วนยกระดับ_5 = {"รับรถได้ต่อชั่วโมง":8000,"ราคาต่อช่อง":8} as const

// ยานพาหนะและขนส่งสาธารณะ · วินมอเตอร์ไซค์ | จุดจอดวินปากซอย | 200,000 บาท | เริ่มเกม
export const T22_วินมอเตอร์ไซค์_1 = {"ราคา":200000} as const

// ยานพาหนะและขนส่งสาธารณะ · รถเมล์ | ป้ายรถเมล์ 300,000 บาท อู่รถ 20 ล้านบาท ตั้งสายเอง | ค่าโดยสาร 8 ถึง 25 บาท | ตำบล
export const T22_รถเมล์_2 = {"สิ่งที่ผู้เล่นสร้าง":[300000,20],"ราคา":[8,25]} as const

// ยานพาหนะและขนส่งสาธารณะ · เรือด่วนและเรือคลอง | ท่าเรือ 5 ล้านบาท | ค่าโดยสาร 10 ถึง 30 บาท | ตำบล
export const T22_เรือด่วนและเรือคลอง_3 = {"สิ่งที่ผู้เล่นสร้าง":5,"ราคา":[10,30]} as const

// ยานพาหนะและขนส่งสาธารณะ · รถไฟฟ้ายกระดับ | ราง 60 ล้านบาทต่อช่อง สถานี 300 ล้านบาท | ค่าโดยสาร 17 ถึง 45 บาท | เมือง
export const T22_รถไฟฟ้ายกระดับ_5 = {"สิ่งที่ผู้เล่นสร้าง":[60,300],"ราคา":[17,45]} as const

// ยานพาหนะและขนส่งสาธารณะ · รถไฟฟ้าใต้ดิน | ราง 150 ล้านบาทต่อช่อง สถานี 800 ล้านบาท | ค่าโดยสาร 17 ถึง 45 บาท | นคร
export const T22_รถไฟฟ้าใต้ดิน_6 = {"สิ่งที่ผู้เล่นสร้าง":[150,800],"ราคา":[17,45]} as const

// ยานพาหนะและขนส่งสาธารณะ · โมโนเรล | ราง 40 ล้านบาทต่อช่อง สถานี 150 ล้านบาท | ค่าโดยสาร 15 ถึง 45 บาท | เมือง
export const T22_โมโนเรล_7 = {"สิ่งที่ผู้เล่นสร้าง":[40,150],"ราคา":[15,45]} as const

// ยานพาหนะและขนส่งสาธารณะ · เรือเฟอร์รี่ไปเกาะ | ท่าเรือเฟอร์รี่ 80 ล้านบาท | ค่าโดยสาร 150 บาท | เมือง
export const T22_เรือเฟอร์รี่ไปเกาะ_8 = {"สิ่งที่ผู้เล่นสร้าง":80,"ราคา":150} as const

// ยานพาหนะและขนส่งสาธารณะ · สนามบินนานาชาติ | สนามบิน 4x8 ช่อง 6,000 ล้านบาท | ค่าธรรมเนียมสนามบิน | นคร
export const T22_สนามบินนานาชาติ_9 = {"สิ่งที่ผู้เล่นสร้าง":[4,8,6000]} as const

// แหล่งท่องเที่ยวในเมือง · ตลาดน้ำ | 15 ล้านบาท | นักท่องเที่ยวไทยและต่างชาติ ค่าเช่าเรือขายของ | ตำบล
export const T24_ตลาดน้ำ_1 = {"ราคา":15} as const

// แหล่งท่องเที่ยวในเมือง · ถนนสตรีทฟู้ดยามค่ำแบบไชน่าทาวน์ | 30 ล้านบาท | สายกิน ช่วงกลางคืน | อำเภอ
export const T24_ถนนสตรีทฟู้ดยามค่ำแบบไชน่าทาวน์_2 = {"ราคา":30} as const

// แหล่งท่องเที่ยวในเมือง · ตลาดนัดสุดสัปดาห์ขนาดใหญ่ | 50 ล้านบาท | คนชอบช็อป ค่าเช่าแผง | อำเภอ
export const T24_ตลาดนัดสุดสัปดาห์ขนาดใหญ่_3 = {"ราคา":50} as const

// แหล่งท่องเที่ยวในเมือง · ถนนแบ็กแพ็คเกอร์ | 40 ล้านบาท | นักท่องเที่ยวงบน้อย โฮสเทลเกิดรอบๆ | เมือง
export const T24_ถนนแบ็กแพ็คเกอร์_4 = {"ราคา":40} as const

// แหล่งท่องเที่ยวในเมือง · สนามมวย | 80 ล้านบาท | คนดูกีฬา เก็บค่าตั๋ว | เมือง
export const T24_สนามมวย_5 = {"ราคา":80} as const

// แหล่งท่องเที่ยวในเมือง · ตึกชมวิวสูงพิเศษ | 1,200 ล้านบาท | นักท่องเที่ยวต่างชาติ เก็บค่าขึ้นชม | นคร
export const T24_ตึกชมวิวสูงพิเศษ_7 = {"ราคา":1200} as const

// แหล่งท่องเที่ยวในเมือง · ศูนย์ประชุมนานาชาติ | 2,000 ล้านบาท | นักธุรกิจ พักโรงแรม 5 ดาว | นคร
export const T24_ศูนย์ประชุมนานาชาติ_8 = {"ราคา":2000,"ดึงใคร":5} as const

// แหล่งท่องเที่ยวในเมือง · สวนสนุกและสวนน้ำ | 600 ล้านบาท | ครอบครัว | เมือง
export const T24_สวนสนุกและสวนน้ำ_9 = {"ราคา":600} as const

// ทะเล หาด และเกาะ · ทางเดินไม้ป่าชายเลน | 8 ล้านบาท | ท่องเที่ยวเชิงนิเวศ กันกัดเซาะ | ตำบล
export const T25_ทางเดินไม้ป่าชายเลน_1 = {"ราคา":8} as const

// ทะเล หาด และเกาะ · โครงการเติมทรายทำหาด (ต่อ 10 ช่อง) | 300 ล้านบาท | เปลี่ยนชายเลนเป็นหาดทราย วางรีสอร์ตและบังกะโลได้ | อำเภอ
export const T25_โครงการเติมทรายทำหาด_ต่อ_10_ช่อง__2 = {"สิ่งที่สร้างได้":10,"ราคา":300} as const

// ทะเล หาด และเกาะ · ถนนเลียบชายหาดและลานจอดรถ | 1 ล้านบาทต่อช่อง | คนเที่ยววันเดียวมาได้ | อำเภอ
export const T25_ถนนเลียบชายหาดและลานจอดรถ_3 = {"ราคา":1} as const

// ทะเล หาด และเกาะ · พื้นที่ร้านค้าริมหาด (สัมปทาน) | 2 ล้านบาท | เก็บค่าเช่าเตียงผ้าใบ ร้านอาหารทะเล | อำเภอ
export const T25_พื้นที่ร้านค้าริมหาด_สัมปทาน__4 = {"ราคา":2} as const

// ทะเล หาด และเกาะ · มารีน่าท่าเรือยอชต์ | 500 ล้านบาท | คนรวยมาเที่ยว เก็บค่าจอดเรือ | นคร
export const T25_มารีน่าท่าเรือยอชต์_5 = {"ราคา":500} as const

// ทะเล หาด และเกาะ · เรือเฟอร์รี่ไปเกาะเทียน | 80 ล้านบาท | เปิดเกาะให้สร้างพูลวิลล่า บังกะโล รีสอร์ต | เมือง
export const T25_เรือเฟอร์รี่ไปเกาะเทียน_6 = {"ราคา":80} as const

// ทะเล หาด และเกาะ · สะพานข้ามทะเลไปเกาะ | 2,000 ล้านบาท | รถไปถึงเกาะ นักท่องเที่ยวเพิ่มมาก แต่เกาะเสี่ยงแออัด | นคร
export const T25_สะพานข้ามทะเลไปเกาะ_7 = {"ราคา":2000} as const

// ทะเล หาด และเกาะ · เทศกาลดนตรีริมหาด | 20 ล้านบาทต่อครั้ง | นักท่องเที่ยวพุ่ง 3 วัน คนแถวนั้นบ่นเสียงดัง | เมือง
export const T25_เทศกาลดนตรีริมหาด_8 = {"ราคา":20,"ผล":3} as const

// เทศกาลประจำปี · 31 ธ.ค. | เคาท์ดาวน์ริมแม่น้ำพร้อมพลุ | โรงแรมเต็ม รถไฟฟ้าต้องเปิดดึก ตำรวจทำงานหนัก
export const T26_31_ธ_ค__9 = {"เดือนในเกม":31} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · ศึกมวยชิงแชมป์โลก | มวยไทยรายการใหญ่ | 30 ล้านบาท | 20,000 | 50 ล้านบาท | สนามมวย | เมือง
export const T27_ศึกมวยชิงแชมป์โลก_1 = {"ค่าจัด":30,"คนมางาน":20000,"รายได้เมืองโดยประมาณ":50} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · เทศกาลดนตรีเกาะเทียน | ปาร์ตี้ริมหาด | 50 ล้านบาท | 40,000 | 120 ล้านบาท | หาดบนเกาะ เฟอร์รี่ ห้องพัก 5,000 ห้อง | เมือง
export const T27_เทศกาลดนตรีเกาะเทียน_2 = {"ค่าจัด":50,"คนมางาน":40000,"รายได้เมืองโดยประมาณ":120,"ต้องมีก่อน":5000} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · ประกวดนางงามนานาชาติ | เวทีนางงามระดับโลก | 40 ล้านบาท | 30,000 | 80 ล้านบาท | ศูนย์ประชุม โรงแรม 5 ดาว | นคร
export const T27_ประกวดนางงามนานาชาติ_3 = {"ค่าจัด":40,"คนมางาน":30000,"รายได้เมืองโดยประมาณ":80,"ต้องมีก่อน":5} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · คอนเสิร์ตศิลปินระดับโลก 2 รอบ | เวิลด์ทัวร์ในสนามกีฬา | 80 ล้านบาท | 100,000 | 200 ล้านบาท | สนามกีฬาแห่งชาติ รถไฟฟ้าถึงสนาม | นคร
export const T27_คอนเสิร์ตศิลปินระดับโลก_2_รอบ_4 = {"งาน (ชื่อในเกม)":2,"ค่าจัด":80,"คนมางาน":100000,"รายได้เมืองโดยประมาณ":200} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · บางกอกบีทส์ 3 วัน | เทศกาลดนตรีอิเล็กทรอนิกส์ระดับโลกแบบ Tomorrowland | 300 ล้านบาท | 150,000 | 600 ล้านบาท | ลานจัดงาน 10x10 ช่อง ห้องพัก 20,000 ห้อง รถไฟฟ้าหรือเฟอร์รี่ถึงงาน โรงพยาบาลใกล้ | นคร
export const T27_บางกอกบีทส์_3_วัน_5 = {"งาน (ชื่อในเกม)":3,"ค่าจัด":300,"คนมางาน":150000,"รายได้เมืองโดยประมาณ":600,"ต้องมีก่อน":[10,10,20000]} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · กรังด์ปรีซ์ถนนในเมือง | รถแข่งสนามถนนระดับโลก | 1,500 ล้านบาท | 300,000 | 2,500 ล้านบาท | ถนน 6 เลนวงรอบยาว 5 กม. สนามบิน ห้องพัก 60,000 ห้อง (ปิดถนน 2 สัปดาห์ รถติดหนัก) | มหานคร
export const T27_กรังด์ปรีซ์ถนนในเมือง_6 = {"ค่าจัด":1500,"คนมางาน":300000,"รายได้เมืองโดยประมาณ":2500,"ต้องมีก่อน":[6,5,60000,2]} as const

// งานระดับโลกที่ผู้เล่นจัดหรือประมูล · เวิลด์เอ็กโซ 6 เดือน | งานแสดงสินค้าโลก | 10,000 ล้านบาท | 20 ล้านคนตลอดงาน | 25,000 ล้านบาท | ชนะการประมูล (โอกาสชนะตามคะแนนเมือง) พื้นที่ 1 เขต | มหานครโลก
export const T27_เวิลด์เอ็กโซ_6_เดือน_7 = {"งาน (ชื่อในเกม)":6,"ค่าจัด":10000,"คนมางาน":20,"รายได้เมืองโดยประมาณ":25000,"ต้องมีก่อน":1} as const

// เหตุการณ์สุ่มและภัยพิบัติ · น้ำเหนือบวกน้ำทะเลหนุน (ทุกราว 10 ปี) | ต.ค. ถึง พ.ย. | คันกั้นน้ำริมแม่น้ำ ประตูระบายน้ำ
export const T28_น้ำเหนือบวกน้ำทะเลหนุน_ทุกราว_10_ปี__2 = {"เหตุการณ์":10} as const

// เหตุการณ์สุ่มและภัยพิบัติ · ฝุ่น PM2.5 | ธ.ค. ถึง มี.ค. | นโยบายทำงานที่บ้าน ตรวจควันรถ ลดโรงงาน ปลูกต้นไม้
export const T28_ฝุ่น_PM2_5_3 = {"เหตุการณ์":2.5} as const

// เหตุการณ์สุ่มและภัยพิบัติ · ซีรีส่ต่างชาติมาถ่ายทำ | สุ่ม | นักท่องเที่ยวพุ่ง 30% นาน 1 ปี คล้ายผลของซีรีส์ที่ถ่ายทำในไทยจริง ([Nation](https://www.nationthailand.com/news/tourism/40059986))
export const T28_ซีรีส่ต่างชาติมาถ่ายทำ_7 = {"สิ่งที่ช่วย":[30,1]} as const

// ระดับฐานะและที่อยู่ · รายได้น้อย | 10,000 ถึง 20,000 บาท | บ้านไม้ริมคลอง ห้องเช่า คอนโดเคหะ | ไม่เกิน 6,000 บาท | งานใกล้บ้าน รถเมล์ถูก ตลาดสด
export const T29_รายได้น้อย_1 = {"รายได้ครัวเรือนต่อเดือน":[10000,20000],"ค่าเช่าที่จ่ายไหว":6000} as const

// ระดับฐานะและที่อยู่ · รายได้กลาง | 20,000 ถึง 60,000 บาท | ทาวน์เฮาส์ อพาร์ตเมนต์ คอนโด 8 ชั้น คอนโดใกล้รถไฟฟ้า | 6,000 ถึง 18,000 บาท | รถไฟฟ้า โรงเรียนดี ห้าง สวน
export const T29_รายได้กลาง_2 = {"รายได้ครัวเรือนต่อเดือน":[20000,60000],"อยู่ที่ไหน":8,"ค่าเช่าที่จ่ายไหว":[6000,18000]} as const

// ระดับฐานะและที่อยู่ · รายได้สูง | มากกว่า 60,000 บาท | บ้านเดี่ยว คอนโดหรูริมน้ำหรือริมหาด | มากกว่า 18,000 บาท | ความปลอดภัย วิวสวย ศูนย์การแพทย์ ความเงียบ
export const T29_รายได้สูง_3 = {"รายได้ครัวเรือนต่อเดือน":60000,"ค่าเช่าที่จ่ายไหว":18000} as const

// กลุ่มประชาชน · มนุษย์เงินเดือน | เดินทางเร็ว รถไฟฟ้า คอนโดใกล้สถานี | รถติดเกิน 45 นาที ค่าเช่าแพง
export const T30_มนุษย์เงินเดือน_1 = {"ไม่พอใจเมื่อ":45} as const

// กลุ่มประชาชน · ครอบครัวมีลูก | โรงเรียน สวน ความปลอดภัย | โรงเรียนไกลเกิน 15 ช่อง อาชญากรรม
export const T30_ครอบครัวมีลูก_5 = {"ไม่พอใจเมื่อ":15} as const

// กลุ่มประชาชน · เจ้าของธุรกิจ | ภาษีต่ำ แรงงานมีฝีมือ ไฟไม่ดับ | ภาษีเกิน 10% ไฟดับ น้ำท่วม
export const T30_เจ้าของธุรกิจ_7 = {"ไม่พอใจเมื่อ":10} as const

// ข่าวเมืองทุก 7 วันในเกม · เสียงเมืองรายวัน | ข่าวจริงจัง ตัวเลขเป็นหลัก | "เมืองเปิดรถไฟฟ้าสายแรก คนนั่ง 80,000 เที่ยวในวันแรก" หรือ "อันดับเครดิตเมืองขึ้นเป็น AA ดอกเบี้ยกู้ถูกลง"
export const T31_เสียงเมืองรายวัน_1 = {"ตัวอย่างพาดหัว":80000} as const

// ข่าวเมืองทุก 7 วันในเกม · ปากซอยนิวส์ | เสียงชาวบ้าน คำเรียกร้อง | "ฝนตกชั่วโมงเดียว ซอย 7 กลายเป็นคลอง ป้าสมศรีพายเรือไปตลาด" หรือ “1,200 คนลงชื่อขอโรงเรียนมัธยมที่เขตบางนา”
export const T31_ปากซอยนิวส์_2 = {"ตัวอย่างพาดหัว":[7,1200]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · การคลัง | เงินสด หนี้ อันดับเครดิต แหล่งรายได้ | "เงินจะติดลบใน 20 วัน ขึ้นภาษีพาณิชย์ 1% หรือกู้ระยะสั้น 30 ล้านบาท"
export const T32_การคลัง_1 = {"ตัวอย่างคำแนะนำ":[20,1,30]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · การศึกษา | เด็กที่ไม่มีที่เรียน สัดส่วนคนจบปริญญาตรี | "เด็ก 640 คนในเขตบางนาไม่มีโรงเรียนในระยะ 15 ช่อง สร้างโรงเรียนประถม 20 ล้านบาท"
export const T32_การศึกษา_2 = {"ตัวอย่างคำแนะนำ":[640,15,20]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · การจ้างงาน | คนว่างงาน ตำแหน่งว่าง ทักษะไม่ตรงงาน | "ว่างงาน 9% ตีโซนอุตสาหกรรมเบาเพิ่ม 40 ช่อง หรือสร้างศูนย์ฝึกอาชีพ"
export const T32_การจ้างงาน_3 = {"ตัวอย่างคำแนะนำ":[9,40]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · ความปลอดภัย | อาชญากรรม เวลาตำรวจถึง ไฟถนนดับ คดีค้าง | "เหตุกลางคืนในเขตคลองเตยสูง เพิ่มไฟถนนและกล้อง 6 จุด"
export const T32_ความปลอดภัย_4 = {"ตัวอย่างคำแนะนำ":6} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · ขยะและสิ่งแวดล้อม | ขยะค้าง หลุมฝังกลบใกล้เต็ม ฝุ่น น้ำเสีย | "หลุมฝังกลบจะเต็มใน 60 วัน สร้างโรงคัดแยกหรือโรงเผาขยะผลิตไฟ"
export const T32_ขยะและสิ่งแวดล้อม_5 = {"ตัวอย่างคำแนะนำ":60} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · สาธารณสุข | คิวรอหมอ ผู้สูงอายุที่เพิ่มขึ้น | "ผู้สูงอายุเพิ่ม 18% ใน 2 ปี สร้างศูนย์ผู้สูงอายุและโรงพยาบาลเขต"
export const T32_สาธารณสุข_6 = {"ตัวอย่างคำแนะนำ":[18,2]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · คมนาคม | แยกที่ติดหนัก เวลาเดินทางเฉลี่ย | "แยกสามย่านติดสีแดงวันละ 3 ชั่วโมง ติดไฟอัจฉริยะหรือเปิดสายรถเมล์"
export const T32_คมนาคม_7 = {"ตัวอย่างคำแนะนำ":3} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · น้ำและผังเมือง | จุดเสี่ยงน้ำท่วม ความจุระบายน้ำ | "หน้าฝนอีก 40 วัน เขตลาดพร้าวรับฝนได้แค่ 60 มม. ต่อชั่วโมง สร้างสถานีสูบน้ำ"
export const T32_น้ำและผังเมือง_8 = {"ตัวอย่างคำแนะนำ":[40,60]} as const

// ระบบที่ปรึกษาและดัชนีเมืองสงบสุข · ท่องเที่ยว | ปฏิทินเทศกาล ห้องพัก เที่ยวบิน คะแนนเมือง | "อีก 45 วันสงกรานต์ ห้องพักขาด 12,000 ห้อง"
export const T32_ท่องเที่ยว_9 = {"ตัวอย่างคำแนะนำ":[45,12000]} as const

// ดัชนีเมืองสงบ สุข รายได้ยั่งยืน · สุข | ความสุขเฉลี่ย คนที่จ่ายค่าเช่าเกิน 30% ของรายได้ เวลาเดินทางเฉลี่ย การว่างงาน
export const T33_สุข_2 = {"วัดจาก":30} as const

// ดัชนีเมืองสงบ สุข รายได้ยั่งยืน · รายได้ยั่งยืน | ไม่มีแหล่งรายได้ไหนเกิน 40% หนี้ไม่เกิน 1.5 เท่าของรายได้ต่อปี เงินสำรองพอจ่าย 3 เดือน รายได้ประจำมากกว่ารายได้ครั้งเดียว
export const T33_รายได้ยั่งยืน_3 = {"วัดจาก":[40,1.5,3]} as const

// ระดับเมืองและการปลดล็อก · 1 ชุมชน | เริ่ม 120 คน | - | ถนน 2 เลน โซนความหนาแน่นต่ำ ป้อมตำรวจ จุดดับเพลิง ศูนย์สาธารณสุข ตลาด วิน | - | 4 นาที (สอนเล่น)
export const T34_1_ชุมชน_1 = {"ระดับ":1,"ประชากร":120,"ปลดล็อก":2,"เวลาจริงโดยประมาณ":4} as const

// ระดับเมืองและการปลดล็อก · 2 ตำบล | 1,000 | ความสุข 50 ขึ้นไป | โรงเรียน รถเมล์ เรือ กล้อง CCTV ศูนย์ยุติธรรมชุมชน ตลาดน้ำ ทางเดินป่าชายเลน | 10 ล้านบาท | 15 นาที
export const T34_2_ตำบล_2 = {"ระดับ":2,"ประชากร":1000,"เงื่อนไขเพิ่ม":50,"รางวัล":10,"เวลาจริงโดยประมาณ":15} as const

// ระดับเมืองและการปลดล็อก · 3 อำเภอ | 10,000 | โรงเรียนและสาธารณสุขครอบคลุม 70% | สน. สถานีดับเพลิง โรงพยาบาลเขต ถนน 4 เลน โซนกลาง ท่าเรือแม่น้ำ เงินกู้โครงการ กฎหมายภาษีโรงแรม เติมทรายทำหาด ซื้อเขตเพิ่ม ศาลแขวง | 50 ล้านบาท | 45 นาที
export const T34_3_อำเภอ_3 = {"ระดับ":3,"ประชากร":10000,"เงื่อนไขเพิ่ม":70,"ปลดล็อก":4,"รางวัล":50,"เวลาจริงโดยประมาณ":45} as const

// ระดับเมืองและการปลดล็อก · 4 เมือง | 50,000 | ดัชนีสมดุลทุกเสา 50 ขึ้นไป | รถไฟฟ้ายกระดับ โมโนเรล ทางด่วน มหาวิทยาลัย โซนสูง โรงแรม 5 ดาว เฟอร์รี่ไปเกาะ ไฟอัจฉริยะ เรือนจำ | 200 ล้านบาท | 2 ชั่วโมง
export const T34_4_เมือง_4 = {"ระดับ":4,"ประชากร":50000,"เงื่อนไขเพิ่ม":50,"ปลดล็อก":5,"รางวัล":200,"เวลาจริงโดยประมาณ":2} as const

// ระดับเมืองและการปลดล็อก · 5 นคร | 250,000 | นักท่องเที่ยว 1 ล้านคนต่อปี | รถไฟฟ้าใต้ดิน สนามบิน ท่าเรือน้ำลึก ศูนย์การแพทย์ ศูนย์ประชุม พันธบัตร ศาลอาญา ตึกชมวิว มารีน่า สะพานไปเกาะ งานดนตรีระดับโลก | 1,000 ล้านบาท | 4 ชั่วโมง
export const T34_5_นคร_5 = {"ระดับ":5,"ประชากร":250000,"เงื่อนไขเพิ่ม":1,"รางวัล":1000,"เวลาจริงโดยประมาณ":4} as const

// ระดับเมืองและการปลดล็อก · 6 มหานคร | 1,000,000 | ดัชนีสมดุลทุกเสา 65 ขึ้นไป นักท่องเที่ยว 5 ล้านคน | อุโมงค์ระบายน้ำยักษ์ ตึกระฟ้า 70 ชั้น กรังด์ปรีซ์ถนน ระบบขนส่งอัจฉริยะ | 3,000 ล้านบาท | 6 ชั่วโมง
export const T34_6_มหานคร_6 = {"ระดับ":6,"ประชากร":1000000,"เงื่อนไขเพิ่ม":[65,5],"ปลดล็อก":70,"รางวัล":3000,"เวลาจริงโดยประมาณ":6} as const

// ระดับเมืองและการปลดล็อก · 7 มหานครโลก | 5,000,000 | นักท่องเที่ยว 30 ล้านคนต่อปี ทุกเสา 70 ขึ้นไป | ประมูลเวิลด์เอ็กโซ แลนด์มาร์กชิ้นสุดท้าย โหมดเล่นต่อไม่จำกัด | ฉากจบพร้อมถ้วยรางวัล | 7 ชั่วโมง
export const T34_7_มหานครโลก_7 = {"ระดับ":7,"ประชากร":5000000,"เงื่อนไขเพิ่ม":[30,70],"เวลาจริงโดยประมาณ":7} as const

// แผนพัฒนาเป็นเฟส · 0 ตั้งโปรเจกต์ | โครงเกม ไฟล์กติกา AGENTS.md ระบบ deploy ฉาก 3 มิติมีแม่น้ำและกล้องโดรน | เปิดลิงก์บนมือถือ หมุน ซูม เอียงกล้องได้ลื่น
export const T35_0_ตั้งโปรเจกต์_1 = {"เฟส":0,"สิ่งที่ได้":3} as const

// แผนพัฒนาเป็นเฟส · 1 เมืองแรก | ถนน โซน บ้านขึ้นเอง เงิน ภาษี เวลา การสอนเล่น 5 ขั้น เซฟ | เล่นจนครบ 1,000 คนได้ภายใน 15 นาที
export const T35_1_เมืองแรก_2 = {"เฟส":1,"สิ่งที่ได้":5,"ทดสอบด้วยตัวเอง":[1000,15]} as const

// แผนพัฒนาเป็นเฟส · 2 บริการเมือง | น้ำ ไฟ ขยะ ตำรวจ ดับเพลิง สาธารณสุข โรงเรียน ความสุข แอปร้องเรียน | ปิดน้ำแล้วคนบ่น เปิดกลับแล้วความสุขขึ้น
export const T35_2_บริการเมือง_3 = {"เฟส":2} as const

// แผนพัฒนาเป็นเฟส · 3 จราจร | รถวิ่งจริง ช่วงเร่งด่วน ไฟแดง ตำรวจกดไฟ รถเมล์ วิน เรือ | แยกสีแดงตอนเช้า ติดไฟแดงแล้วดีขึ้น
export const T35_3_จราจร_4 = {"เฟส":3} as const

// แผนพัฒนาเป็นเฟส · 4 เศรษฐกิจเต็ม | ค่าเช่า ทรัพย์สินเมือง ธนาคาร นำเข้าส่งออก เกษตร อุตสาหกรรม งบประจำปี | เงินไม่ติดขัดนานเกิน 3 นาที
export const T35_4_เศรษฐกิจเต็ม_5 = {"เฟส":4,"ทดสอบด้วยตัวเอง":3} as const

// แผนพัฒนาเป็นเฟส · 5 ความคืบหน้า | ระดับเมือง ที่ปรึกษา ดัชนีสมดุล ข่าว 7 วัน หน้าวิเคราะห์ ปฏิทิน | ทำตามที่ปรึกษาอย่างเดียวแล้วขึ้นระดับได้
export const T35_5_ความคืบหน้า_6 = {"เฟส":5,"สิ่งที่ได้":7} as const

// แผนพัฒนาเป็นเฟส · 6 ท่องเที่ยวและทะเล | โรงแรม หาด เกาะ เทศกาล งานระดับโลก รถไฟฟ้า สนามบิน | สงกรานต์แรกห้องเต็มและเงินเข้าตามคาด
export const T35_6_ท่องเที่ยวและทะเล_7 = {"เฟส":6} as const

// แผนพัฒนาเป็นเฟส · 7 ความสงบและภัย | อาชญากรรม ศาล เรือนจำ น้ำท่วม ฝุ่น ไฟดับ เหตุการณ์สุ่ม | ฝน 80 มม. แล้วเขตที่ไม่มีสถานีสูบน้ำท่วมจริง
export const T35_7_ความสงบและภัย_8 = {"เฟส":7,"ทดสอบด้วยตัวเอง":80} as const

// แผนพัฒนาเป็นเฟส · 8 ภาพ เสียง และขัดเกลา | แสงเงา กลางคืน ฝน โมเดล CC0 เสียง PWA ปรับสมดุล | เทียบกับภาพอ้างอิง มือถือได้ 30 เฟรมต่อวินาที
export const T35_8_ภาพ_เสียง_และขัดเกลา_9 = {"เฟส":8,"สิ่งที่ได้":0,"ทดสอบด้วยตัวเอง":30} as const

// Runtime aliases convert design units to THB and fractions.
export const economy={cash:T7_ปกติ_2.เงินเริ่ม*1_000_000,tax:T10_ภาษีรายได้และการค้า_1.ผู้เล่นปรับได้[2]/100,districtCost:20_000_000}
export const soiCapacity=T21_ซอยแคบ_1_เลน_1.รับรถได้ต่อชั่วโมง
export const time={speeds:[0,T9_1x_1.ความเร็ว,T9_3x_ค่าเริ่มต้น__2.ความเร็ว,T9_10x_3.ความเร็ว] as number[],normal:Number(T9_3x_ค่าเริ่มต้น__2.ความเร็ว),tickMs:25,second:1000,day:24,minutes:60,start:9}
