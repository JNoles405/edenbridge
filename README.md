# Edenbridge

A persistent, browser-based city builder. Found a settlement in a river valley
and grow it in real time: place and upgrade buildings on an isometric map,
connect them with roads, feed your residents through production chains, and
use the terrain — forests, rocks, water — to your advantage. Your city keeps
working while you are away.

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000.

Play the live build at https://edenbridge-xi.vercel.app (deployed from `main`).

## Controls

- Drag to pan, scroll to zoom. On a phone: one finger pans, two fingers pinch to zoom, tap the map to close a sheet. The + / − buttons are under More on a phone.
- Pick a building from the bar at the bottom (grouped in tabs: homes, production, food, safety, decor), then click the map to place it. Roads: drag to paint.
- Click a building to see its output and to upgrade, move or demolish it. Upgraded buildings change: most get a bigger, finer model at level 4 and a grand one at level 8, and fly a gold pennant at level 10.
- 🌷 **Decor** (build bar): flower beds, gardens, banners, fountains and statues raise harmony nearby, and together make the town beautiful, which lifts the mood.
- 🏘️ **Districts**: workplaces of the same kind built close together (within 2 tiles) work up to 15% faster.
- 🌉 **Neighbours** (Edenbridge menu, from Town Hall 3): build a Trading Post, then bridges to three neighbouring towns, and run trade routes that swap your goods for theirs every hour.
- ☁️ **Cloud saves** (Edenbridge menu, once set up; see docs/SERVER_SETUP.md): sign in to keep one city across devices. Signed out, the city saves in the browser as before.
- 📖 **Chronicle** (Edenbridge menu): the town's history, year by year.
- 🐪 **Visitors** (top left): now and then someone comes to town for 20 minutes: a merchant, a bard, the royal inspector, hungry pilgrims, or in the cold seasons wolves that slow your woodcutters until you hire hunters.
- 🎯 **Goals** (top left): a chain of small goals that teaches the game one system at a time, each with a reward. Before a season turns, a warning says what to get ready.
- 📚 **Research**: 47 studies in four branches (land, craft, trade, town) from the first village to Town Hall 10. The later ones cost books, glass and tools, and four times you must choose one of two for good. 🎓 A **University** (Town Hall 5) lets two studies run at once and speeds them all.
- 🐟 **Fishery**: build it on the riverbank to catch fish. Cottages eat fish alongside bread, and a town that eats both is happier. Fish run in spring; the catch falls in winter.
- 🌱 **Seasons** (top bar): two hours each. Farms grow most in summer and stop in winter, woodcutters work faster in autumn, and in winter cottages eat more bread and burn wood, or the town goes cold, and a cold winter ends in strikes. Cold homes also fall ill; a Herbalist nurses the sick back to work. In spring the river floods riverside buildings for a while (farms get rich silt from it); Levees hold it back. Each autumn a harvest fair comes to town, paying well for grain and bread you may want for winter. Summer heat troubles homes without gardens or fountains nearby, and wooden buildings can catch fire: a fire that burns out costs a level (it never destroys), so build Wells, which put out fires within 3 tiles.
- 🙂 **Contentment** (top bar) shows the town's mood and what drives it. A miserable town works slower and its workplaces strike; feed it, give homes harmony, find work for idle hands, or hold a festival.
- 🎉 **Festivals you plan**: choose the food, the music and the games. Each season has its favourites, and the same thing twice running counts half. Stalls go up on the green, the square fills with people, and guests from other towns leave coins and good word behind.
- 🌉 **A working river**: drag a bridge across to open the far bank. A watermill's wheel drives the bakeries, sawmills, weavers, smithies and printers near it. Barges run between two landings and carry raw goods from the workplaces beside them. Wheels and barges stop when the river freezes.
- **Townspeople you can follow**: tap anyone on the map to see their name, age, home, job and what is on their mind, and the camera walks with them until you let them go.
- **A rival lord**: Lord Varrick sends an envoy, then a spy who hides among your townspeople, then an army that camps in sight of the town. Prepare, hold the siege, and choose what becomes of him.
- **An army**: train spearmen, archers and riders, pick a line-up and a tactic, and watch them fight bandit camps, raids and the rival lord. Clear lost places on the world map, and send soldiers with caravans to hunt robbers. Computer foes only.
- **Fairer costs**: upper levels climb more gently, stores hold more, and fine crafts earn their keep. `npm run balance` plays six towns for ten days to check.
- 📜 **Orders** (top bar) shows three requests for goods. Deliver them for coins and reputation; reputation raises what later orders pay. The badge counts orders you can fill now.
- Workplaces need workers. New ones take idle residents when they finish building; use − and + (or Fill) in the building panel to move people between jobs. The 👥 counter shows how many residents are idle.
- 🎵 **Sound and music** (Edenbridge menu): a soundtrack that changes with the seasons and the time of day, birds, crickets, wind, axes and hammers at work, crackling fires. All made in code; they start after your first tap.
- 🐦 **Wings over the town**: swallows cross the sky, gulls wheel over the quays, bees work the hives, and fireflies glow in the woods at night. All modelled in Blender.
- 🌙 **Night shifts** (building panel): a workshop or field can work through the night for 35% more output, but each night shift costs the town 3 mood.
- 🏅 **Honours** (Edenbridge menu): the town earns titles as it grows (Hamlet, Village, Town, Market Town, City, Great City), each with a purse of coins, and 25 achievements, each worth a point of reputation.
- 🏘️ **Burghers and new goods** (Town Hall 4 and 5): Townhouses home burghers, who pay far more taxes when the town supplies cloth and ale. New chains: sheep → wool → weaver → cloth; hops → brewery → ale; iron mine → smithy → tools. Upgrades to level 6 and above need tools.
- 🍎 **Orchards and bees** (Town Hall 3): orchards blossom in spring and fruit in autumn; hives work spring to autumn, better among flowers, and each helps the other. Homes enjoy fruit and honey as treats: more taxes and a better mood, and no harm when there are none.
- 🏇 **Stables** (Town Hall 4): horses pull the carts, so raw goods arrive faster and caravans come home sooner. Every midsummer the town's horse runs against three neighbours; feed it, shoe it and hire a trainer first, then watch the race.
- 🍺 **Tavern and heroes** (Town Hall 4): ale becomes coins and good cheer, and travelling heroes stop by. Hire a knight, a scholar, a ranger, a giant or a guide for a day or three, each with a skill that changes how the town runs.
- ⛵ **Harbour** (Town Hall 5): a ship sails in every spring, summer and autumn. Buy rare goods, fill its hold for a big payout, and welcome settlers who make their home by the quay.
- 🖥️ **A clear desktop view**: one row of the goods you choose, a Stores panel for all of them (how full, how long they last, what makes them), labelled buttons down the side, and a picture on every build card. Keys: B build bar, G goods, O orders, T research, M map.
- 🎓 **School** (Town Hall 3): timed courses train residents in a trade (farming, woodcraft, masonry, baking, fishing, crafts); a fully skilled crew works 25% faster.
- 🎁 **Daily gift** (top left): claim a gift once a day (the day turns at midnight UTC). Days in a row climb a seven-day ladder to the crown's weekly gift; miss a day and it starts over. Gifts grow with the Town Hall.
- 🗡️ **Bandit raids** (Town Hall 3): bands of bandits (never other players) are sighted half an hour before they strike. Staffed Watchtowers, and the militia (paid in bread), defend the town. Enough defence drives them off for a bounty; too little and they carry off a share of every stored good (never coins, never buildings).
- 🐪 **Caravans to distant markets** (Trading Post, Town Hall 3): send up to 100 goods per Town Hall level to one of four far-off markets (Saltmere, Highcairn, Ambergate from Town Hall 4, Sunreach from Town Hall 5). Each buys only some goods, its prices change every six hours and are fixed when the caravan leaves. Farther markets pay more and add reputation, but take up to 12 hours and risk robbers taking half the takings unless you hire guards. Two caravans can be on the road at once.
- 🏛️ **Wonders** (Wonders tab): three great monuments, one of each per town, raised to level 5 at great cost. The Hanging Gardens (Town Hall 4) add +3 mood per level, the Sun Colossus (Town Hall 5) +8% taxes per level, and the Star Observatory (Town Hall 5) makes studies 8% faster per level.
- 🗺️ **Land** (Edenbridge menu, Buy land): the island is split into 6×6 plots. A town starts with the middle 4×4 plots; land outside is shaded. Buy plots one at a time next to land you own; each costs more than the last, and the Town Hall allows 3 plots per level.
- ⛈️ **Weather**: the sky changes every two hours (shown next to the season). Rain waters the fields (+15% for farms, hop gardens and sheep) and keeps summer fires from starting; storms slow outdoor work by 25% and their lightning may set a building alight as they begin; winter brings snow instead of storms. Rain streaks, a grey sky and lightning flashes are drawn on the map, and the rain and thunder sounds follow the weather.
- 🏝️ **New-game options** (Edenbridge menu, Start a new city): choose the island (River valley, Wildwood, Highlands or Lakeland) and the difficulty (Gentle, Steady or Harsh: starting goods, and how often fires and bandits come).
- 🏘️ **Neighbours** (needs sign-in, off until the server is set up): visit other towns, lend a hand (5 a day), guilds (+2% taxes per member, up to 20%), a player market, and invite links that bring a friend a welcome gift and you a settler.
- ⚙️ **Settings** (Edenbridge menu): master, music, effects and ambience volumes; the music track; weather and villagers on the map. The bakery windmill's sails turn while it works. Download your city as a file, or load one (Settings, Save file).
- 🧭 **World map** (Edenbridge menu): one shared continent 4000 leagues across — seas, coasts, meadows, forests, hills and snowy peaks — where every player's town has its own fixed spot on land. Your neighbours and the caravan markets sit around your town, with roads to the ones you trade with and caravans on the move. Every town, peak and tree on it is a model in the same style as your own streets, and each market city has its own look. Zoom from the whole world down to single trees; crowded towns merge into numbered circles, and a search box finds any town by name.
- 🌍 **A living map**: the world map has the same season, hour and weather as your town: snow on the roofs in winter, lit towns at night, ships at sea and clouds that drift over.
- 🌫️ **Lost places**: twelve ruins, towers, shrines, standing stones, mines and caves lie in the mist around your town. Send explorers; they come back with goods, a tale and a piece for the museum, and the mist clears.
- 🏕️ **Outposts** (from Town Hall 3): found a lumber, mining and fishing camp in the wilds and raise each to level 5. A wagon brings its goods home every two hours.
- ⛵ **Shipyard** (Town Hall 5): build up to three boats of your own, load them and send them to four far ports for tools, glass, iron or fine goods. Take a pilot, or risk a storm.
- 🏺 **Museum** (Town Hall 3): shows the 25 pieces found by explorers, boats, scouts and heroes. Visitors pay to see them, and each of the six whole sets gives the town a lasting bonus.
- 🐈 **Pets and wild animals**: cats and dogs about the streets, deer and foxes at the edge of the woods.
- 🏷️ **Town names**: name your town when you found it, or later in Settings. The name shows in the top bar, on the world map, in the chronicle and to visitors.
- 💡 **First-time hints**: the first time you open each panel (orders, mood, research, trade, honours, the world map, a workplace…) a short note says what it is for. Settings can show them all again.
- 📱 **Install on your phone**: open the site and choose "Add to Home Screen" (Safari) or "Install app" (Chrome). It opens full screen, and it opens offline once it has been loaded.
- 🏆 **Ranks, gifts and guild projects** (with accounts): a leaderboard of the largest towns; send a friend one gift of goods a day; pool goods into your guild's project to raise its level and everyone's taxes.
- 🌱 **Daughter towns**: at Town Hall 10, send settlers to found a new town. It starts small again but keeps your honours and reputation, gets +10% output from every workplace for each town before it (up to +50%), and starts with extra coins.
- 🧭 **Advisor and guide**: Steward Hale walks a new town through its first goals with a "Show me" button on each, and the advisor names the most pressing problem (fire, strike, food or wood running out, no road, idle hands, full stores) with a button to the fix.
- 🧓 **Townsfolk**: Old Bram the miller, Sister Ada, Captain Rook, Mira the weaver and Tobin the smith each have a three-step story that unfolds over hours. Finish one for a lasting perk (more farm grain, +5 mood, faster woodcutters, more cloth, more iron).
- 🗺️ **Expeditions** (Town Hall 2): send a 2-hour scouting party or a 6-hour trek. They come home with goods, rare finds, a tale that spreads your name, or a scrap of an old map: three scraps lead to a lost ruin and its treasure.
- 🌦️ **Weather and sound**: rain splashes and puddles on the roads that dry in the hour after, morning mist, snow on the roofs in winter; a dawn chorus, an owl at night, the clink of workshops and a festival crowd.
- 💎 **Fine crafts**: a glassworks (wood and stone into glass), a jeweller (iron and glass into fine goods) and a printing house (planks and cloth into books; every level makes studies faster).
- 💨 **Smoke and omens**: workshops with chimneys foul the air for homes within two tiles (less tax, a little less mood). Droughts, plagues and sieges come with a warning sign first, and wells, herbalists or watchtowers prepare the town.
- 🗓️ **Weekly challenges and midwinter**: three goals each week (in the Honours panel) that pay coins and reputation, and a Midwinter Tree that can only go up in winter.
- 📷 **Photo mode**: hide the interface, pick the time of day and save a picture of the town. Buildings grow lantern posts at level 5 and flower boxes at level 8.
- 🌍 **World events**: realm-wide spells every two days (a bumper year, the iron rush, a royal wedding, silver shoals, the timber fair), the same for every town because they come from the date.
- 🔔 **Notifications**: when switched on in Settings, the game tells you about finished buildings, studies, expeditions, bandits, fires, strikes and omens while it is open in the background.
- 🎩 **Merchants**: a third social class. Merchant's houses (Town Hall 7) pay the most taxes, but only when the town sells them ale, books, glass and fine goods.
- 📜 **Town laws**: eight permanent laws (long days or a day of rest, the tithe or tax relief, fire wardens, the night watch, bread for the poor, guild charters), one every two hours.
- 🛠️ **Specialised buildings**: from level 5, farms, woodcutters, bakeries, breweries, weavers and smithies choose one of two paths for good (a granary or an orchard, an armoury or a toolworks…).
- 🏛️ **The council**: from Town Hall 3, seat a steward, a marshal and a treasurer from the townsfolk you have helped (or Steward Hale). Each has their own skills and draws a wage.
- 🧭 **Exploring**: land past your borders lies in fog. Scouts reveal rich seams, fertile meadows, old groves, hot springs and ruins; buildings on a known site get its bonus.
- ⛺ **Bandit camps**: from Town Hall 3 bandits pitch camps past your borders, making raids likelier until they leave or you burn them out with your towers, armouries, marshal and militia, for loot.
- 🤝 **Alliances and rivalries**: a neighbour at 6 friendship will ally with you and send men against raids and camps; or declare a rivalry, stop trading, and beat them at a daily contest of size for coins and reputation.
- 🐑 **Life about the town**: sheep and cows graze round the farms, ducks paddle and boats sail the river, and fireworks go up over the Town Hall during a festival.
- 📈 **History and the gazette**: the Chronicle counts the town every season and graphs population, coins, buildings, reputation and mood, and prints a gazette for every year gone by.
- ⌨️ **Undo, copy and shortcuts**: undo the last placement, move or demolition for 30 seconds (Ctrl+Z), copy a building from the inspector (C), R roads, L land, E explore. Settings add a text size and colour-blind friendly map colours.
- 📊 **Balance simulator**: `npm run balance` plays four towns for two weeks with a bot and writes the numbers to `docs/balance-runs.md` (notes in `docs/BALANCE.md`).
- 📋 **Transfer codes**: Settings → Save file → "Copy as text" turns the whole town into one line of text to paste on another device.
- 👪 **Families**: tap a home to meet the household living there; children grow up, and with a school they join the trades skilled.
- 🗳️ **Factions and the mayor**: farmers, guilds and merchants vie for favour; each year the town elects a mayor with a bonus and a quirk (Council panel).
- 🧱 **Walls and gates**: drag out a stone wall, hang gates on the roads that cross it; homes inside the ring add defence and lose less to raids.
- 🚰 **District health**: crowded streets need a well and a drain nearby, or their people fall ill in any season.
- 🌙 **Night market**: after dark a smuggler sells cheap goods, if you dare the watch.
- 🛒 **Carts and new sounds**: handcarts carry goods along the roads from producer to user; a camp horn, fireworks and the gazette bell.
- ⚔️ **Guild wars, auction house, disaster relief** (online, once accounts are on): weekly guild standings with prizes, timed auctions with held bids, and relief for towns hit by fire, flood or bandits.
- 🎄 **Midwinter festival** (18 December – 2 January): a daily gift calendar, a daily feast, lanterns, snow and the Midwinter Tree in any season.
- 💧 **Marsh land**: some plots are boggy and must be drained before building; farms on drained marsh grow 25% more.
- ⭐ **Councillors grow with service**: Seasoned, Veteran and Legendary ranks, each adding skill in every seat.
- 📜 **Story chapters**: The Old Bridge, The Fever Year and The Iron Crown, each three stages and a choice of two lasting endings.
- 🗝️ **Heirlooms**: settlers founding a daughter town carry one family heirloom with a lasting perk; they add up over the generations.
- 🏁 **Weekly challenge town**: a separate town on a map everyone shares for the week, with one goal and a best time; your own town is untouched.
- ⏯️ **Timelapse**: photo mode replays your town being built, building by building.
- 🛡️ **Town crest designer**: design your shield; it shows by your name, on the world map and in guild lists.
- 🐪 **Player caravans and guild halls** (with accounts): send goods to friends by caravan across the world map, and see each guild's hall between its members' towns.
- ⚙️ **Workshop pace** (in a workshop's panel): Rush (×1.3 output and inputs, ×1.6 fire risk, −1.5 mood each, up to −8), Steady, or Careful (×0.8 output from ×0.6 inputs; workshops with inputs only).
- ⚖️ **Events with choices**: every few hours a dilemma may come (a healer, a drought, a feast, a gale, smugglers, rush orders…). Each choice has its own cost and effect; with no answer in four hours the town takes the last one.
- 📜 **Neighbour requests** (Trade panel, from Town Hall 2): each neighbour asks for a delivery within a day, for coins and reputation. Deliveries build friendship (♥), and each heart adds 3% to that town's bridge route; a request left to run out costs a heart.
- ✦ **Fine goods**: workshops that turn inputs into goods make 2% of their output as fine goods (×2 when Careful, ×½ when Rushed, more with trained crews). Sell them to the city for 40 coins each (Trade panel), or send them to Ambergate and Sunreach by caravan.
- 🧭 **Town paths** (Town Hall 5, once only): Trade (caravans and orders pay 15% more), Craft (upgrades 15% cheaper) or Faith (+6 mood).
- 🎪 **More life on the map**: the sawmill's saw spins and throws sawdust, a cart rolls out of the mine, gulls wheel over a working fishery, bunting goes up over the Town Hall square during a festival, and snowmen appear by some homes in winter. At dusk the villagers walk home off the roads; two stay out on watch with lanterns.
- Esc or right-click leaves build mode.

## Credits

Models by Kay Lousberg (CC0), rendered into sprites by `scripts/bake`: [KayKit Medieval Hexagon Pack](https://kaylousberg.itch.io/kaykit-medieval-hexagon) (buildings, conifers, rocks), [KayKit Forest Nature Pack](https://kaylousberg.itch.io/kaykit-forest) (broadleaf trees, bushes) , [KayKit Resource Bits](https://kaylousberg.itch.io/resource-bits) (resource piles) and [KayKit Character Pack: Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) (townsfolk and workers, animated).

Everything else on the map that is an object (the Merchant's House, Glassworks, Jeweller, Printing House, statues, the farm barn, the sheep shed, sheep, cows, ducks, boats, the hop garden, gardens and flower beds, and the props: the snowman, the Midwinter tree, lanterns, walls and gates, fences, lamps, carts and their loads, scaffolding, pennants, bandit camps and so on) was modelled in Blender for this game by `scripts/blender/edenbridge_models.py` and `scripts/props/edenbridge_props.py` and baked the same way.

Flames on burning buildings: [Fire VFX Pack](https://dolkyns.itch.io/fire-vfx-pack-animated-2d-effects) by Dolkyns, used under its licence (use and modification in games allowed; the files may not be passed on by themselves). Scaled down by `scripts/fire-sheets.mjs`.

Music: "Medieval Castle Loop" by [ebunny](https://pixabay.com/users/ebunny-22480773/) on [Pixabay](https://pixabay.com/music/main-title-medieval-castle-loop-366828/), under the Pixabay Content License. The generated seasonal tune is still there as the other track in Settings.

## More

- Game design: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- How the project is run, decisions and known traps: [HANDOVER.md](HANDOVER.md)
