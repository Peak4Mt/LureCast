// ---------- Colour variants and their real sizes ----------
// Colour schemes: hue, saturation and how much lighter (+) or darker (-) to make each colour.
const COATS = {
  gold:[45,.95,.12], albino:[25,.28,.62], black:[230,.12,-.55], silver:[210,.1,.3], crimson:[355,.8,-.05],
  azure:[210,.85,0], emerald:[145,.65,-.08], violet:[275,.6,0], orange:[22,.95,.05], yellow:[52,.95,.12],
  pink:[330,.75,.22], teal:[178,.7,0], brown:[26,.5,-.2], olive:[75,.45,-.1], ice:[195,.6,.45],
};
// One or two relatives of each drawing, as species in their own right: [name, colour scheme].
const VARIANTS = {
  'Goldfish':[['Black Moor','black'],['Pearlscale','albino']], 'Rainbow Trout':[['Golden Trout','gold'],['Steelhead','silver']],
  'Clownfish':[['Black Clownfish','black'],['Pink Skunk Clownfish','pink']], 'Flounder':[['Olive Flounder','olive'],['Albino Flounder','albino']],
  'Catfish':[['Channel Catfish','olive'],['Albino Catfish','albino']], 'Betta':[['Turquoise Betta','teal'],['Golden Betta','gold']],
  'Seahorse':[['Crimson Seahorse','crimson'],['Violet Seahorse','violet']], 'Yellow Tang':[['Purple Tang','violet'],['White Tang','albino']],
  'Blue Tang':[['Yellow-belly Tang','teal'],['Midnight Tang','black']], 'Koi':[['Ogon Koi','gold'],['Asagi Koi','azure']],
  'Angelfish':[['Golden Angelfish','gold'],['Black Lace Angelfish','black']], 'Salmon':[['Sockeye Salmon','crimson'],['Ivory King Salmon','albino']],
  'Pufferfish':[['Green Puffer','emerald'],['Blue Puffer','azure']], 'Moorish Idol':[['Golden Idol','gold'],['Ghost Idol','ice']],
  'Parrotfish':[['Blue Parrotfish','azure'],['Rainbow Parrotfish','pink']], 'Mandarinfish':[['Green Mandarin','emerald'],['Red Mandarin','crimson']],
  'Lionfish':[['Black Volitan','black'],['Dwarf Sunset Lionfish','orange']], 'Barracuda':[['Yellowtail Barracuda','yellow'],['Black Barracuda','black']],
  'Moray Eel':[['Golden Moray','gold'],['Snowflake Moray','silver']], 'Yellowfin Tuna':[['Bluefin Tuna','black'],['Albacore','silver']],
  'Manta Ray':[['Chocolate Manta','brown'],['Ghost Manta','ice']], 'Swordfish':[['Bronze Swordfish','brown'],['Silver Swordfish','silver']],
  'Ocean Sunfish':[['Golden Sunfish','gold']], 'Hammerhead Shark':[['Golden Hammerhead','gold']], 'Great White Shark':[['Ghost White','albino']],
  'Sardine':[['Golden Sardine','gold'],['Blueback Sardine','azure']], 'Shrimp':[['Blue Shrimp','azure'],['Ghost Shrimp','ice']],
  'Starfish':[['Blue Sea Star','azure'],['Crimson Sea Star','crimson']], 'Blue Crab':[['Red Crab','crimson'],['Albino Crab','albino']],
  'Mackerel':[['King Mackerel','silver'],['Golden Mackerel','gold']], 'Sea Urchin':[['Red Urchin','crimson'],['Green Urchin','emerald']],
  'Jellyfish':[['Moon Jelly','ice'],['Sea Nettle','orange']], 'Lobster':[['Blue Lobster','azure'],['Golden Lobster','gold']],
  'Cod':[['Red Cod','crimson'],['Black Cod','black']], 'Red Snapper':[['Yellow Snapper','yellow'],['Pink Snapper','pink']],
  'Cuttlefish':[['Violet Cuttlefish','violet'],['Flamboyant Cuttlefish','crimson']], 'Octopus':[['Blue Octopus','azure'],['Mimic Octopus','brown']],
  'Squid':[['Firefly Squid','azure'],['Ghost Squid','ice']], 'Stingray':[['Blue-spotted Stingray','teal'],['Black Stingray','black']],
  'Flying Fish':[['Violet Flyer','violet'],['Golden Flyer','gold']], 'Grouper':[['Red Grouper','crimson'],['Golden Grouper','gold']],
  'Lanternfish':[['Emerald Lanternfish','emerald'],['Violet Lanternfish','violet']], 'Nautilus':[['Golden Nautilus','gold'],['Crimson Nautilus','crimson']],
  'Mahi-Mahi':[['Blue Mahi','azure'],['Silver Mahi','silver']], 'Anglerfish':[['Red Angler','crimson'],['Ghost Angler','ice']],
  'Blobfish':[['Grey Blobfish','silver']], 'Marlin':[['Black Marlin','black'],['Golden Marlin','gold']],
  'Oarfish':[['Golden Oarfish','gold']], 'Whale Shark':[['Albino Whale Shark','albino']], 'Giant Squid':[['Abyssal Squid','black']],
  'Boxfish':[['Blue Boxfish','azure'],['Golden Boxfish','orange']], 'Hermit Crab':[['Blue Hermit','azure'],['Violet Hermit','violet']],
  'Needlefish':[['Azure Needlefish','azure'],['Silver Needlefish','silver']], 'Sea Snake':[['Banded Krait','azure'],['Golden Sea Snake','gold']],
  'Sea Turtle':[['Hawksbill Turtle','brown'],['Leatherback Turtle','black']], 'Sawfish':[['Green Sawfish','olive'],['Ghost Sawfish','ice']],
  'Coelacanth':[['Brown Coelacanth','brown'],['Golden Coelacanth','gold']], 'Gulper Eel':[['Crimson Gulper','crimson'],['Ghost Gulper','ice']],
  'Narwhal':[['Golden Narwhal','gold'],['Albino Narwhal','albino']], 'Orca':[['Brown Orca','brown'],['White Orca','albino']],
};
for (const d of DEEP) VARIANTS[d.name] = d.kin;
function recolour(hex, [hue, sat, light]) {
  if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(c => c + c).join('');
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255);
  let l = (Math.max(...rgb) + Math.min(...rgb)) / 2;
  if (l > 0.95 || l < 0.13) return hex;                       // leave pure whites and black lines alone
  l = light > 0 ? l + (1 - l) * light : l * (1 + light);
  const a = sat * Math.min(l, 1 - l);
  const channel = k => { const t = (k + hue / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(t - 3, 9 - t, 1)))); };
  return '#' + [0, 8, 4].map(k => channel(k).toString(16).padStart(2, '0')).join('');
}
// Typical length in cm where a relative differs from the fish it was drawn from.
const LENGTHS = {
  'Pearlscale':10, 'Golden Trout':30, 'Steelhead':80, 'Olive Flounder':60, 'Channel Catfish':55, 'Purple Tang':22,
  'Sockeye Salmon':60, 'Dwarf Sunset Lionfish':15, 'Yellowtail Barracuda':70, 'Snowflake Moray':80, 'Bluefin Tuna':250,
  'Albacore':100, 'Ghost Shrimp':4, 'Red Crab':15, 'King Mackerel':110, 'Moon Jelly':30, 'Sea Nettle':40, 'Red Grouper':80,
  'Golden Grouper':100, 'Flamboyant Cuttlefish':8, 'Mimic Octopus':60, 'Firefly Squid':7, 'Blue-spotted Stingray':35, 'Black Marlin':400, 'Leatherback Turtle':180, 'Hawksbill Turtle':85, 'Banded Krait':100,
};
// Each relative lives a little farther out and deeper than the original, is rarer and worth more,
// and prefers a different time of day or weather.
const EVERY = [];
for (const base of FISH) {
  EVERY.push(base);
  (VARIANTS[base.name] || []).forEach(([name, coat], i) => {
    const k = i + 1, art = `${base.art}~${k}`;
    const d0 = Math.min(base.d0 > 232 ? 780 : 232, base.d0 + [15, 30][i]);
    const fish = {
      art, name, base, r: base.r === 5 ? 5 : Math.min(4, base.r + k), d0,
      d1: base.d1 > 900 ? 999 : Math.max(d0 + 30, base.d1 + 20 * k),
      z0: base.z0 === 0 ? 0 : base.z0 + k, z1: base.z1 > 900 ? 999 : Math.min(base.z1 > 66 ? 190 : 66, base.z1 + 2 * k),
      value: Math.round(base.value * [1.3, 1.8][i]), cm: LENGTHS[name] || base.cm,
    };
    habitat(fish, CYCLES[(CYCLES.indexOf(base.loves) + k) % 3]);
    EVERY.push(fish);
  });
}
FISH.splice(0, FISH.length, ...EVERY);

// Saves from before the variants were species kept their counts under the original fish.
for (const [art, entry] of Object.entries(S.log)) {
  if (!entry.v) continue;
  for (const [k, n] of Object.entries(entry.v)) {
    const own = FISH.find(f => f.art === `${art}~${k}`);
    if (own) S.log[own.art] = { n, best:own.cm };
    entry.n = Math.max(0, entry.n - n);
  }
  delete entry.v;
  if (!entry.n) delete S.log[art];
}

