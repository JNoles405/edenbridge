// The words of the letters home (letters.ts): six people who left, three letters
// each, three replies to every letter, and an ending for each way of answering.
// `home` draws the writer back, `on` sends them on their way, `help` costs a
// little and keeps the two of you close.

import type { BuildingType } from "./config";

export type Way = "home" | "on" | "help";
/** `then` opens the next letter: what came of your answer. */
export interface Reply { way: Way; say: string; then: string }
export interface Arc {
  /** Why they left, in a few words. */
  why: string;
  letters: { text: string; replies: [Reply, Reply, Reply] }[];
  ends: Record<Way, string>;
  /** What they bring home with them. */
  skill: { name: string; types: BuildingType[]; text: string };
}
export const ARC_IDS = ["river", "clock", "hill", "stage", "salt", "wed"] as const;
export type ArcId = (typeof ARC_IDS)[number];

export const ARCS: Record<ArcId, Arc> = {
  river: {
    why: "Went upriver with a boat crew",
    letters: [
      { text: "I should have said goodbye properly. The boat was leaving, and I have wanted to know what is round the second bend since I was seven. It is a third bend. The crew says my knots are a disgrace. Is it all right that I went?", replies: [
        { way: "home", say: "The door is open whenever you like", then: "I read your letter out on deck. They went quiet at the part about the door." },
        { way: "on", say: "Tell us what is round the third", then: "Round the third bend is a heron who hates us. You did ask." },
        { way: "help", say: "Here is some good rope. Practise", then: "The rope came! I have tied everything on this boat to everything else. The captain asked me to stop." },
      ] },
      { text: "We took on water at the narrows and I found the leak before anybody else did, because I was asleep on it. Now they call me the carpenter. I have never built so much as a stool. What do I do when they find out?", replies: [
        { way: "home", say: "Our sawyers will teach you. Come back", then: "I keep thinking about the smell of our sawmill. Nobody warns you that you can miss a smell." },
        { way: "on", say: "Learn faster than they notice", then: "I learned faster than they noticed. The new rudder even turns the way you want. Mostly." },
        { way: "help", say: "We are sending you a book and a plane", then: "The book is mostly mould now, but the plane is a beauty. I built a stool. Everyone has sat on it, out of politeness." },
      ] },
      { text: "There is a yard for sale at the river mouth. A small one, with one slipway and a goat that comes with it. The crew would come in with me. I lie awake and count planks. Tell me what you would do. You were always good at building things.", replies: [
        { way: "home", say: "Build your boats here, with us", then: "" },
        { way: "on", say: "Buy the yard. Mind the goat", then: "" },
        { way: "help", say: "We will put a little money in", then: "" },
      ] },
    ],
    ends: {
      home: "I sold my share of the goat. Look for a boat with a crooked rudder, low in the water, because I am bringing every tool I own and showing your sawyers what a river teaches you about wood.",
      on: "The yard is ours. The first boat went down the slip this morning and stayed on top of the water, which I am told is the main thing. This is your part of the first sale. You said buy it, so it is your fault.",
      help: "The sign over the yard has two names on it, and one is the name of our town. Everybody who comes to buy a boat asks where that is, and I tell them. It takes about an hour.",
    },
    skill: { name: "River carpentry", types: ["sawmill", "woodcutter", "shipyard"], text: "Sawmills, woodcutters and the shipyard make 4% more" },
  },
  clock: {
    why: "Went to the city to learn clockmaking",
    letters: [
      { text: "The city has forty clocks and no two agree. My master says that this is a scandal, and also the reason we eat. I sweep, mostly. Yesterday I was allowed to hold a spring. It got away. We are still looking for it.", replies: [
        { way: "home", say: "Our clock is slow. It misses you", then: "Is it still slow? Good. I would not like it to be somebody else who mends it." },
        { way: "on", say: "First sweep, then springs. Keep at it", then: "You were right about sweeping. I found the spring." },
        { way: "help", say: "Warm socks and honey are on the way", then: "The honey lasted a week and got me three friends. The socks are the envy of the whole attic." },
      ] },
      { text: "I have made a clock. It loses four minutes a day, but it has a little door, and a small brass miller comes out at noon and looks disappointed. My master laughed until he had to sit down. Then he said I might be good at this. I did not know what to do with my face.", replies: [
        { way: "home", say: "The miller would feel at home here", then: "The real miller wrote to me as well. He wants to know if it is meant to be him. It is." },
        { way: "on", say: "Make another. Make it lose three", then: "Two minutes. TWO. And this one has a duck." },
        { way: "help", say: "We should like to order one. Paid ahead", then: "My first order! I put it up on the wall. The order, not the clock. The clock has to be made now." },
      ] },
      { text: "My master is going blind and has not told anyone. I knew before he did. He wants to leave me the shop, the forty clocks and all the arguments. I love it here, and I dream about home every night. What does a sensible person do?", replies: [
        { way: "home", say: "Bring the old master here with you", then: "" },
        { way: "on", say: "Take the shop. He chose well", then: "" },
        { way: "help", say: "Take it, and we will send a helper", then: "" },
      ] },
    ],
    ends: {
      home: "We are coming, both of us, and eleven boxes that tick. He says that he can hear a badly cut wheel from across a room, so tell the smiths to be careful, or to be ready.",
      on: "It is my name on the glass now. I did what he did on my first day, and told the sweeper to look for a spring. Here is something from the till. The town clock is on time, by the way. I asked a pedlar to check.",
      help: "Your helper cannot tell a spring from a spoon and is the best thing that ever happened to this shop. The old master teaches by ear, all day long. We drink to you at noon, when the miller comes out.",
    },
    skill: { name: "Fine metalwork", types: ["smithy", "jeweller", "glassworks"], text: "Smithies, jewellers and glassworks make 4% more" },
  },
  hill: {
    why: "Took over an uncle's farm in the hills",
    letters: [
      { text: "My uncle's farm is a roof, a wall, and a great deal of opinion from the neighbours. There are nine sheep. I was told twelve. The neighbours look at my sheep and then they look at theirs, and nobody says anything.", replies: [
        { way: "home", say: "There is room for nine sheep here", then: "I told the sheep about your offer. Eight of them seemed keen." },
        { way: "on", say: "Count the neighbours' sheep. At night", then: "I counted. Twelve. We have had a talk, with cake, and everybody is friends." },
        { way: "help", say: "We are sending seed and a good dog", then: "The dog took one look at the hill and took charge of it. She has also brought back three sheep. I did not ask from where." },
      ] },
      { text: "It rained for eleven days and the top field came down into the bottom field. So now I have one field, and it is steep. An old woman walked past and said that is how you get good soil. Then she laughed for a long time.", replies: [
        { way: "home", say: "Our fields stay where you put them", then: "Flat fields. I had forgotten that there were such things. I dreamed about one." },
        { way: "on", say: "Then plant it. She sounds as if she knows", then: "I planted it. She came back to look, and she did not laugh. From her that is a medal." },
        { way: "help", say: "Here are planks for a terrace", then: "The terrace holds! Children come to jump off it. I have been told that this means it is a proper part of the hill now." },
      ] },
      { text: "We brought in the harvest. All of us, the neighbours too, by lantern, with the storm coming over the ridge like something with legs. Afterwards nobody went home. They have asked me to speak for the valley at the spring market. Me! I never even spoke up at supper.", replies: [
        { way: "home", say: "You could speak for our farms", then: "" },
        { way: "on", say: "Speak. Loudly, and first", then: "" },
        { way: "help", say: "Speak for both of us, and trade with us", then: "" },
      ] },
    ],
    ends: {
      home: "The valley gave me a farewell that went on for three days, and a bag of the seed that grows on a slope in the rain. Think what it will do on the flat. I am walking down with the dog. The sheep chose to stay.",
      on: "I spoke. I went first and I was loud, and we got the best price in thirty years. Half of a thirteenth sheep is yours, but she would not fit in the envelope, so this is what she fetched.",
      help: "It is settled: our carts will stop with you first, every year, before anybody else. The old woman came to the signing. She says that she knew your town when it was four huts and a cow. She says the cow ran it.",
    },
    skill: { name: "Hill farming", types: ["farm", "sheepfarm", "dairy"], text: "Farms, sheep farms and dairies make 4% more" },
  },
  stage: {
    why: "Ran off with the travelling players",
    letters: [
      { text: "Please do not be cross. I am the back half of a horse. Everybody starts there, they tell me, and the front half has been very kind. We play in a barn tonight. If you listen towards the east at about nine, that will be the laughing.", replies: [
        { way: "home", say: "We saved your seat by the fire", then: "Thank you for the seat. I think about it when the barn has no door." },
        { way: "on", say: "Be the best back half there ever was", then: "They clapped for the back half. For ME. The front half has gone a little quiet." },
        { way: "help", say: "Cloth, for a better horse", then: "The new horse is magnificent. It has eyelashes. We have had to write it a bigger part." },
      ] },
      { text: "The one who plays the queen lost her voice, and I knew all the words, because there is not much to do inside a horse but listen. So I was the queen. I forgot the crown. I wore a pie dish. Nobody in the whole barn breathed when I died.", replies: [
        { way: "home", say: "Die here next time. We would weep", then: "I would so like to die at home. You know what I mean by that." },
        { way: "on", say: "Keep the pie dish", then: "The pie dish is in every play now. People ask for it by name." },
        { way: "help", say: "We will send you a real crown", then: "The crown is far too good for us. I sleep with it under my pillow, and I have a dent in my head." },
      ] },
      { text: "The old player who leads us wants to stop. She asked us all who should go in front, and they all looked at me, and I looked behind me. There is a play I have been writing, about a small town and the people in it. You might know some of them.", replies: [
        { way: "home", say: "Put it on here, and stay", then: "" },
        { way: "on", say: "Lead them. The road suits you", then: "" },
        { way: "help", say: "We will pay for the first night", then: "" },
      ] },
    ],
    ends: {
      home: "We open on your square. The old player is coming to watch, and then she means to sit down somewhere for good, and so do I. Everybody works better with a tune in their head. You will see.",
      on: "The play went on in the capital. In the third act somebody comes home, and grown bakers cried into their aprons. This is the town's share of the takings. You are in it, you know. You have the best lines.",
      help: "The first night was full to the rafters. Above the stage we painted the name of the town that paid for it. We carry the board with us now, everywhere, and hang it up first.",
    },
    skill: { name: "Work songs", types: ["weaver", "bakery", "brewery"], text: "Weavers, bakeries and breweries make 4% more" },
  },
  salt: {
    why: "Signed on with a salt ship",
    letters: [
      { text: "The sea is exactly as large as they said, and I would like it to stop. I have been sick in three different directions. The cook says that it passes. The cook has been saying so for thirty years, and he is green.", replies: [
        { way: "home", say: "Dry land has not moved an inch", then: "I told the cook that our land has not moved an inch. He wept." },
        { way: "on", say: "Look at the edge of it, not at the waves", then: "Looking at the edge works! I have been promoted to standing up." },
        { way: "help", say: "Ginger biscuits, a whole tin", then: "The biscuits cured me, and the cook as well. He would like to marry whoever bakes for you." },
      ] },
      { text: "We were becalmed for nine days. No wind, no sound, and the stars were in the water too, so that there was no telling which way up we hung. I thought about our street, one door at a time. I got every name right except for the house with the blue pot.", replies: [
        { way: "home", say: "They ask after you, at the blue pot", then: "The blue pot! Of course. I said the name out loud, and the wind got up. I do not say that the one led to the other." },
        { way: "on", say: "Few people ever see that. Remember it", then: "I have been drawing it, the stars in the water. The captain wants one for the cabin." },
        { way: "help", say: "Here is a drawing of the street", then: "I have pinned the street up over my bunk. The others come and pick out houses for themselves. You have eleven new neighbours." },
      ] },
      { text: "The captain has found an island where the salt lies on the shore like snow. Somebody has to stay, and rake it, and keep a light burning. They say that it is quiet work. I have become very fond of quiet. I have also become very fond of all of you.", replies: [
        { way: "home", say: "There is a light here that needs you", then: "" },
        { way: "on", say: "Keep the light. Someone must", then: "" },
        { way: "help", say: "Keep it, and we will send company", then: "" },
      ] },
    ],
    ends: {
      home: "I am on the last boat before the ice, with a sack of the good white salt and everything the sea has taught me about fish, wind and patience. Put the kettle on. Not yet. In about three weeks.",
      on: "The light is lit. I raked my first barrel today, and the seals came to look me over. Sell this for the town. On clear nights the stars are in the water, both ways up, and I am not lost at all.",
      help: "Your two stayed the summer and will not hear of leaving. We have a table now and somebody to argue with. On maps they have begun to write our town's name on this shore, very small, in blue.",
    },
    skill: { name: "Salting and netting", types: ["fishery", "harbour", "lodge"], text: "Fisheries, the harbour and hunting lodges make 4% more" },
  },
  wed: {
    why: "Married into a mason's family over the ridge",
    letters: [
      { text: "The wedding was lovely, thank you for the cheese. My new family are masons, every one, back to somebody called Old Grit. They do not talk at meals. They tap. I think that two taps means more soup. I have had a great deal of soup.", replies: [
        { way: "home", say: "Come for a visit, and bring your love", then: "We both want to come. My love has never seen a river that goes slowly. They are all in a hurry here." },
        { way: "on", say: "Tap back", then: "I tapped back! There was a silence, and then the grandmother laughed so hard that she had to be tapped herself." },
        { way: "help", say: "More cheese is on its way", then: "The cheese was passed round with great care, and weighed in the hand, and called sound. That is the word they use for cathedrals." },
      ] },
      { text: "They have given me a chisel. It was Old Grit's own. I have ruined two good stones and made one bad cat. The grandmother put the cat on the wall by the door, where everybody can see it. I am not sure if that is praise.", replies: [
        { way: "home", say: "Our wall has no cat. It needs one", then: "I have cut a second cat, for you. It is a little better. It has the right number of legs." },
        { way: "on", say: "It is praise. Cut a bird next", then: "The bird is on the chapel. The CHAPEL. It looks like a loaf, but a loaf that is about to sing." },
        { way: "help", say: "Our quarry has better stone. Have some", then: "Your stone! They passed their hands over it, all nine of them, and nobody tapped for a whole minute." },
      ] },
      { text: "There will be a child in the spring. The grandmother is carving the cradle out of one block. It will need four people to rock it. We lie and talk about where a child should grow up: under the ridge where the stone is, or by the slow river where I did.", replies: [
        { way: "home", say: "By the slow river, of course", then: "" },
        { way: "on", say: "Under the ridge, with Old Grit's hammer", then: "" },
        { way: "help", say: "Both. We will mend the road between", then: "" },
      ] },
    ],
    ends: {
      home: "We are coming down with the thaw, three of us by then, and the cradle on a cart of its own. My love wants to see your quarry before the house. You will like each other. Do not expect a lot of talk.",
      on: "She was born in the night, with a fist like a mallet. We named her after the river. The grandmother sends this for the town that sent her a grandchild to boast of, and she says two taps. More soup.",
      help: "The road is so good now that the grandmother rode down it, and back, and down again. The child will have two homes, and will be late for supper in both. At the top of the pass there is a stone cat. That one is yours.",
    },
    skill: { name: "Old Grit's way with stone", types: ["quarry", "mine", "pottery"], text: "Quarries, mines and potteries make 4% more" },
  },
};
