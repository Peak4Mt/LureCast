// ---------- The second wave of sea life: 58 species, including the Mythic tier ----------
// Their pictures are drawn in fishart.js.
const DEEP = [];
{
  // [art, name, rarity, from m, to m, shallowest, deepest, value, cm, loves, two relatives]
  // 999 means there is no far or deep end.
  const add = (art, name, r, d0, d1, z0, z1, value, cm, loves, kin) => {
    DEEP.push({ art, name, r, d0, d1, z0, z1, value, cm, loves, kin:kin.split(',').map(k => k.split(':')) });
  };

  // Common
  add('61_anchovy','Anchovy',0, 0,150, 0,8, 6,12,'day','Golden Anchovy:gold,Violet Anchovy:violet');
  add('62_herring','Herring',0, 20,200, 0,14, 10,30,'rain','Red Herring:crimson,Blueback Herring:azure');
  add('63_perch','Perch',0, 0,120, 1,12, 9,28,'day','Yellow Perch:yellow,White Perch:silver');
  add('64_goby','Goby',0, 0,90, 2,22, 8,8,null,'Neon Goby:azure,Blackeye Goby:black');
  add('65_wrasse','Wrasse',0, 10,160, 2,16, 14,25,'day','Ballan Wrasse:brown,Cuckoo Wrasse:azure');
  add('66_damselfish','Damselfish',0, 0,130, 1,12, 11,8,'day','Golden Damsel:gold,Sergeant Major:yellow');
  add('67_sprat','Sprat',0, 150,999, 0,10, 30,12,null,'Copper Sprat:orange,Ice Sprat:ice');
  add('68_hatchetfish','Hatchetfish',0, 200,999, 40,100, 45,6,null,'Violet Hatchetfish:violet');
  add('69_bristlemouth','Bristlemouth',0, 240,999, 70,140, 70,7,null,'Emerald Bristlemouth:emerald,Crimson Bristlemouth:crimson');
  add('70_snailfish','Snailfish',0, 260,999, 130,999, 110,25,null,'Pink Snailfish:pink,Ghost Snailfish:ice');
  // Uncommon
  add('71_carp','Carp',1, 0,100, 0,10, 22,60,'rain','Mirror Carp:silver,Golden Carp:gold');
  add('72_pike','Pike',1, 10,130, 0,10, 32,90,'rain','Muskellunge:brown,Silver Pike:silver');
  add('73_tilapia','Tilapia',1, 0,90, 1,10, 24,40,'day','Red Tilapia:crimson,Blue Tilapia:azure');
  add('74_sea_bream','Sea Bream',1, 60,300, 6,30, 60,35,'day','Gilthead Bream:gold,Black Bream:black');
  add('75_triggerfish','Triggerfish',1, 80,300, 8,30, 75,40,'day','Clown Triggerfish:black,Queen Triggerfish:teal');
  add('76_surgeonfish','Surgeonfish',1, 90,320, 5,25, 72,30,'day','Powder Surgeonfish:ice,Sohal Surgeonfish:olive');
  add('77_haddock','Haddock',1, 120,500, 10,40, 80,55,'night','Silver Haddock:silver,Golden Haddock:gold');
  add('78_pollock','Pollock',1, 150,999, 15,50, 90,80,'rain','Olive Pollock:olive,Azure Pollock:azure');
  add('79_sablefish','Sablefish',1, 220,999, 50,110, 150,75,'night','Golden Sablefish:gold,Violet Sablefish:violet');
  add('80_rattail','Rattail',1, 230,999, 60,130, 170,70,null,'Silver Rattail:silver,Bronze Rattail:brown');
  add('81_tripodfish','Tripodfish',1, 250,999, 110,999, 240,36,null,'Blue Tripodfish:azure,Red Tripodfish:crimson');
  add('82_giant_isopod','Giant Isopod',1, 260,999, 90,999, 230,40,null,'Violet Isopod:violet,Albino Isopod:albino');
  // Rare
  add('83_arowana','Arowana',2, 20,200, 0,6, 140,80,'rain','Red Arowana:crimson,Platinum Arowana:silver');
  add('84_piranha','Piranha',2, 50,250, 2,14, 150,30,'rain','Black Piranha:black,Golden Piranha:gold');
  add('85_frogfish','Frogfish',2, 80,300, 10,34, 160,25,'night','Yellow Frogfish:yellow,Black Frogfish:black');
  add('86_porcupinefish','Porcupinefish',2, 90,320, 8,30, 170,45,null,'Golden Porcupinefish:gold,Spotted Burrfish:olive');
  add('87_tarpon','Tarpon',2, 130,999, 0,18, 220,200,'day','Golden Tarpon:gold,Indigo Tarpon:violet');
  add('88_sturgeon','Sturgeon',2, 120,600, 14,50, 280,250,'rain','White Sturgeon:albino,Black Sturgeon:black');
  add('89_wahoo','Wahoo',2, 200,999, 0,20, 320,170,'day','Azure Wahoo:azure,Emerald Wahoo:emerald');
  add('90_viperfish','Viperfish',2, 250,999, 70,150, 360,30,'night','Crimson Viperfish:crimson,Silver Viperfish:silver');
  add('91_fangtooth','Fangtooth',2, 260,999, 60,140, 380,16,'night','Red Fangtooth:crimson,Brown Fangtooth:brown');
  add('92_dragonfish','Dragonfish',2, 280,999, 80,160, 440,40,'night','Violet Dragonfish:violet,Emerald Dragonfish:emerald');
  add('93_king_crab','King Crab',2, 240,999, 60,999, 420,150,null,'Golden King Crab:gold,Blue King Crab:azure');
  add('94_chimaera','Chimaera',2, 300,999, 90,170, 520,110,null,'Silver Chimaera:silver,Violet Chimaera:violet');
  // Epic
  add('95_giant_trevally','Giant Trevally',3, 180,999, 4,30, 600,150,'day','Black Trevally:black,Golden Trevally:gold');
  add('96_sailfish','Sailfish',3, 230,999, 0,22, 850,300,'day','Indigo Sailfish:violet,Silver Sailfish:silver');
  add('97_tiger_shark','Tiger Shark',3, 200,999, 8,40, 750,420,'night','Sand Tiger:brown,Ghost Tiger Shark:ice');
  add('98_electric_ray','Electric Ray',3, 250,999, 30,80, 800,140,'rain','Violet Torpedo:violet,Azure Torpedo:azure');
  add('99_thresher_shark','Thresher Shark',3, 260,999, 10,50, 900,500,'rain','Bigeye Thresher:violet,Golden Thresher:gold');
  add('100_wolffish','Wolffish',3, 270,999, 40,90, 850,120,null,'Spotted Wolffish:olive,Blue Wolffish:azure');
  add('101_goblin_shark','Goblin Shark',3, 300,999, 70,150, 1100,350,'night','Crimson Goblin:crimson,Albino Goblin:albino');
  add('102_beluga','Beluga',3, 320,999, 10,60, 1200,450,'rain','Rosy Beluga:pink,Smoky Beluga:silver');
  add('103_frilled_shark','Frilled Shark',3, 340,999, 80,160, 1300,180,'night','Bronze Frilled Shark:brown,Teal Frilled Shark:teal');
  add('104_dumbo_octopus','Dumbo Octopus',3, 360,999, 110,999, 1500,30,null,'Golden Dumbo:gold,Ice Dumbo:ice');
  // Legendary
  add('105_basking_shark','Basking Shark',4, 300,999, 8,50, 1900,900,'day','Olive Basking Shark:olive,Albino Basking Shark:albino');
  add('106_opah','Opah',4, 350,999, 30,90, 2100,180,'day','Golden Opah:gold,Violet Opah:violet');
  add('107_humpback_whale','Humpback Whale',4, 380,999, 6,60, 2400,1400,'rain','Azure Humpback:azure,White Humpback:albino');
  add('108_greenland_shark','Greenland Shark',4, 400,999, 80,170, 2700,600,null,'Ancient Greenland Shark:olive,Frost Greenland Shark:ice');
  add('109_sperm_whale','Sperm Whale',4, 430,999, 60,160, 3000,1600,'night','Brown Sperm Whale:brown,Moby:albino');
  add('110_colossal_squid','Colossal Squid',4, 480,999, 110,999, 3400,1200,'night','Ghost Colossal Squid:ice,Violet Colossal Squid:violet');
  // Mythic
  add('111_hippocampus','Hippocampus',5, 500,999, 0,40, 4500,350,'day','Golden Hippocampus:gold,Violet Hippocampus:violet');
  add('112_megalodon','Megalodon',5, 520,999, 50,130, 5500,1700,'night','Crimson Megalodon:crimson,Ghost Megalodon:ice');
  add('113_plesiosaur','Plesiosaur',5, 540,999, 10,60, 5200,1200,'rain','Amber Plesiosaur:orange,Black Plesiosaur:black');
  add('114_sea_serpent','Sea Serpent',5, 560,999, 20,90, 6000,1800,'rain','Scarlet Serpent:crimson,Golden Serpent:gold');
  add('115_dunkleosteus','Dunkleosteus',5, 580,999, 60,140, 6500,800,null,'Rust Dunkleosteus:brown,Silver Dunkleosteus:silver');
  add('116_kraken','Kraken',5, 600,999, 120,999, 8000,2000,'night','Abyssal Kraken:black,Golden Kraken:gold');
  add('117_abyss_dragon','Abyss Dragon',5, 650,999, 140,999, 9000,1500,null,'Ember Dragon:crimson,Frost Dragon:ice');
  add('118_leviathan','Leviathan',5, 700,999, 100,999, 10000,1900,'rain','Ivory Leviathan:albino,Emerald Leviathan:emerald');
}
