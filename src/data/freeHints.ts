// Hints for the free games, written for this plugin in original wording from the games' published
// step-by-step solutions, and checked against the game itself where a replay was possible.
// Keyed by the game id the plugin derives from the file name (the name "Add free games" saves it under).

import type { BundledHintBook } from "../hints";

export const FREE_HINTS: Record<string, BundledHintBook> = {
	tangle: {
		title: "Spider and Web",
		credit:
			"Based on the community's step-by-step solution to release 4, rewritten here in new words. " +
			"Hints start as nudges and end with the answer.",
		sections: [
			{
				title: "How the game works",
				questions: [
					{
						q: "What is going on, and why does the man keep interrupting?",
						hints: [
							"You are a spy being questioned. What you play are your own memories, replayed as you describe them to him.",
							"He wants a believable account of how you broke into his base, and he judges it by the actions you take in each replayed scene.",
							"His yes/no questions matter far less than what you do in the scenes. When he is satisfied with a scene, he lets it end and moves on.",
						],
					},
					{
						q: "What does it mean when the text looks different?",
						hints: [
							"When a command gets a reply in a different style, your character is hiding something from the man at that moment.",
							"Treat those moments as clues. They point at what really happened, which matters later.",
						],
					},
					{
						q: "I do not know what to try.",
						hints: [
							"The game is mostly a straight line, and every clue sits in a description. Examine things and re-read rooms.",
							"Mistakes cost little. Save before anything risky and try odd actions to see what they do.",
							"Look for the ventilator grille in each room. Most do not matter, but two of them matter a great deal.",
						],
					},
				],
			},
			{
				title: "The door in the alley",
				questions: [
					{
						q: "How do I get through the door at the end of the alley?",
						hints: [
							"Examine the door and the black plate beside it, and try pushing the plate.",
							"Your first attempt is meant to go wrong: if you simply walk away, the man cuts in and makes you tell it again.",
							"The second time, knock on the door, then keep waiting. Eventually the man hands you a lockpick. Accept it.",
							"The third time, put the lockpick (the game also answers to \"rod\") on the plate and wait until its light turns green. The door opens.",
						],
					},
					{
						q: "What should I answer when the man asks me things?",
						hints: [
							"Mostly it does not change anything. He is checking whether your story hangs together.",
							"When he asks about your equipment, answering \"no\" to \"was that all you carried?\" is fine.",
						],
					},
				],
			},
			{
				title: "The white corridors",
				questions: [
					{
						q: "There is a gap in the ceiling at the corner by the doors.",
						hints: [
							"From White Junction go north. You can jump up and hang from the gap.",
							"While hanging, look in the hole.",
							"There is a small wrapped package up there. Take it, then drop down. Watch how the game words what happens next.",
						],
					},
					{
						q: "Which vents are the important ones?",
						hints: [
							"Almost every room has a ventilator grille, and most are only scenery.",
							"One is reached by hanging from the ceiling at that corner by the doors. The other is above a filing cabinet later on, near where the guards catch you.",
							"You will use both to hide things, so remember where they are.",
						],
					},
					{
						q: "A squad of guards is coming through the tee junction.",
						hints: [
							"You cannot walk past them, and they will notice you if you stay in the open.",
							"Wait until you can hear or see them close, then give them something else to look at: a noise.",
							"Throw the lockpick east, down the dead-end hall. The guards go to investigate and you can slip north.",
						],
					},
					{
						q: "How do I get past the laboratory door?",
						hints: [
							"You do not have a way to open it right now. This is not the moment.",
							"Listen for the guards near the door, wait for them to leave, then go east to a different room.",
						],
					},
				],
			},
			{
				title: "The annex",
				questions: [
					{
						q: "What are all these gadgets, and how do they fit together?",
						hints: [
							"Some devices do things (the scan scrambler, a lamp, the acid, the blast). Others control them (a key, a button, a voice module, a toggle, a timer).",
							"A control is joined to a device with \"connect ... to ...\". Keys and buttons act briefly, voice and toggle switch on and off, the timer cycles.",
							"Examine each piece. Reading the keywords on the voice module tells you what to say.",
						],
					},
					{
						q: "How do I get into the rooms off the annex?",
						hints: [
							"Look into each of the north, east and south rooms first.",
							"You need the scan scrambler to get past the sensors, joined to a control. The voice control is easier than the timer.",
							"Take the scrambler and the voice module, connect the module to the scrambler, then put the scrambler down; you cannot carry it into the rooms.",
							"Say the \"on\" word (tango), walk through, and say the \"off\" word (waltz) when you are inside. Reverse it to come out.",
						],
					},
					{
						q: "What is worth taking from the south room?",
						hints: [
							"Look around; there is a pen.",
							"Examine the pen and its nib. It is a knock-out drug pen.",
						],
					},
					{
						q: "What should I do in the north room?",
						hints: [
							"Examine the chair, the acid and the metal bands.",
							"Sit in the chair and look around, repeatedly.",
							"Keep looking until a ghostly image of the man appears. Examine him, wait for the image to fade, then get up and leave.",
						],
					},
					{
						q: "Can I do this with the timer instead?",
						hints: [
							"Yes, but timing matters. Connect the timer to the scrambler and set its green and blue dials to 1.",
							"Drop the scrambler, then push the green and blue buttons together so it cycles.",
							"You have to switch the timer off again with the green button when you are done.",
						],
					},
				],
			},
			{
				title: "Getting captured",
				questions: [
					{
						q: "The guard at the south door will not let me through.",
						hints: [
							"Wait for the door to open.",
							"Stab him with the drug pen.",
						],
					},
					{
						q: "Where do I hide my equipment?",
						hints: [
							"The man will take everything you have, so hide it first.",
							"Climb the filing cabinet, examine the wall, and open the vent.",
							"Put everything you are carrying into the vent, then go down. Take the guard's gun.",
						],
					},
				],
			},
			{
				title: "Turning the tables",
				questions: [
					{
						q: "I am strapped in the chair and the man has put my things on his desk.",
						hints: [
							"Look at his desk and examine the items on it. Is anything missing?",
							"Think about what you did to the chair earlier, and which of your gadgets you had joined to it.",
							"Say the voice keyword (tango). The acid does the rest and you are free.",
						],
					},
					{
						q: "I am free of the chair. What now?",
						hints: [
							"You will want to stop the man, then take what is useful from his desk.",
							"Hit the man, search him, and take everything from the desk. Then leave south and southwest.",
						],
					},
				],
			},
			{
				title: "Escape and the laboratory",
				questions: [
					{
						q: "How do I open the door to the wiring room?",
						hints: [
							"The lockpick opens it the same way as the alley door: put it on the plate and wait for the light to go green.",
						],
					},
					{
						q: "What do I do in the wiring room?",
						hints: [
							"Disconnect the radio.",
							"Then connect the button to the blast tab and push it. You get a bang. Go back out and pick up your lockpick.",
						],
					},
					{
						q: "How do I get my gun back and deal with the guards?",
						hints: [
							"Return to the corner by the doors and jump up to the ceiling vent.",
							"Open the vent and take the gun. You can shoot the guards now, or just avoid them.",
						],
					},
					{
						q: "How do I get into the laboratory?",
						hints: [
							"Go to the lab door and use the lockpick on the plate, as before, and wait for it to open.",
							"Take the lockpick back, go west, and open the panel.",
							"Shoot the layer inside the panel. It delays the guards and gives you time.",
						],
					},
				],
			},
			{
				title: "The endings",
				questions: [
					{
						q: "What are the different endings?",
						hints: [
							"You can die, you can fail to make a difference (leaving something behind), or you can make a difference.",
							"To win, keep your spy equipment from the enemy and either take the research with you or destroy it.",
						],
					},
					{
						q: "How do I take the research with me?",
						hints: [
							"Search the table, take the papers and the plate, and read the papers.",
							"Put the plate in the cabinet and close it. Examine the console and push the upper control.",
							"Examine the display and push the oval. This stops the teleporter bringing you back to the lab. Open the flap.",
							"Push the lower control, enter the platform, close the flap, read the papers and wait. This is the best ending.",
						],
					},
					{
						q: "How do I destroy the research instead?",
						hints: [
							"Examine the coffee maker, take the pot, and put the papers in the alcove.",
							"Push the tiny control on the device. Put the plate in the cabinet and close it, then examine the papers: they are burning.",
							"Take the burning papers, then put everything you carry on the table. You are destroying your own equipment as well. Then set up the teleporter as for the other ending: upper control, oval, open the flap.",
							"Wait until a guard mentions a hole big enough to fire through. Push the lower control, enter the platform and close the flap. Neither side gets the teleporter.",
						],
					},
				],
			},
		],
	},

	photopia: {
		title: "Photopia",
		credit:
			"Based on the community's step-by-step solution, rewritten here in new words and checked against the game where possible. " +
			"These hints only cover how to get through each scene, nothing about the story itself.",
		sections: [
			{
				title: "How the game works",
				questions: [
					{
						q: "The game says it is not understanding me. What are the rules?",
						hints: [
							"Photopia is a string of short scenes. Most are over in a handful of moves, and a few need you to do one particular thing.",
							"There is no ask or tell. Use talk to followed by a person, and pick from the menu that appears.",
							"If a scene says you are not carrying a compass, you can still move with the command exit.",
							"If you are stuck in a scene, waiting is often the right move.",
						],
					},
				],
			},
			{
				title: "The early scenes",
				questions: [
					{
						q: "The opening car scene",
						hints: [
							"Say no if you are asked about instructions, then just wait a couple of turns. Talking to the driver is optional.",
						],
					},
					{
						q: "The red planet: how do I find the greenhouse?",
						hints: [
							"The layout is different each time you play, so there is no fixed route. Go down the ladder, then wander.",
							"A clicking sound in your helmet gets louder as you approach the greenhouse.",
							"Keep your moves simple and write them down, because you will have to walk the route backwards.",
						],
					},
					{
						q: "The red planet: what do I take, and how do I finish?",
						hints: [
							"In the greenhouse ruins, take the undamaged container. That only works in the right place.",
							"Walk back using the opposite of each direction, in reverse order, until you reach the landing site.",
							"Then go up to climb into the ship, which ends the scene.",
						],
					},
					{
						q: "The back yard and the pool",
						hints: [
							"Use exit twice to get out of the house, then get in the pool.",
							"After that, wait and follow the instructions you are given.",
						],
					},
					{
						q: "The airlock",
						hints: [
							"Press the big blue button to open the door, then go down.",
						],
					},
				],
			},
			{
				title: "The undersea castle",
				questions: [
					{
						q: "How do I get out of the castle?",
						hints: [
							"The great hall has doorways north and south. North is the keep, with a spiral staircase that stops at the ceiling. Do not use it yet.",
							"Explore until you find the throne room. Take the pickaxe and the shovel from there, and read what the game says as you take the pickaxe closely.",
							"Return to the keep and go up the stairs.",
						],
					},
					{
						q: "What do I do in the dark?",
						hints: ["Nothing. Wait until it passes."],
					},
				],
			},
			{
				title: "The golden beach",
				questions: [
					{
						q: "How do I finish the beach?",
						hints: [
							"Stand up first, then pick up the seed pod, the shovel and a gold coin. Other treasure cannot be taken.",
							"Go north and dig with the shovel. The shovel may break, but you can now take a treasure chest.",
							"Go north again, then northwest. The platinum seashell stays where it is.",
						],
					},
				],
			},
			{
				title: "Home and school",
				questions: [
					{
						q: "The garage",
						hints: [
							"Use exit, then talk to Alley and ask her to come inside.",
							"Then talk to her again: first about astronaut selection, then about space camp.",
						],
					},
					{
						q: "Sky blue",
						hints: [
							"Take off your spacesuit, go up twice, then down twice.",
						],
					},
					{
						q: "The school gym",
						hints: [
							"Turn off the spotlight, then talk to Alley and ask if she can come to the dance on Friday.",
						],
					},
					{
						q: "The second car scene",
						hints: ["Wait, or talk to Alley if you want more of the conversation."],
					},
				],
			},
			{
				title: "The forest",
				questions: [
					{
						q: "What needs doing in the forest?",
						hints: [
							"Examine the trees first, then wait until the wolf starts whimpering.",
							"Open the treasure chest and take the dirt, then drop it.",
							"Talk to the weather man and ask him for some rain.",
							"Finally give the coin to the weather man.",
						],
					},
				],
			},
			{
				title: "The last scenes",
				questions: [
					{
						q: "Alley's bedroom",
						hints: [
							"Talk to Alley and ask where she gets her ideas from. After the long passage of text, turn off the light.",
						],
					},
					{
						q: "The nursery",
						hints: ["Do what the game tells you to."],
					},
				],
			},
		],
	},

	curses: {
		title: "Curses",
		credit:
			"Based on the community's step-by-step solution (release 12, still accurate for later releases), rewritten here in new words. " +
			"This is a very big, very hard game: hints are grouped by area and each one ends in the answer.",
		sections: [
			{
				title: "How the game works",
				questions: [
					{
						q: "Tips that help everywhere",
						hints: [
							"Type help at the start: the author's instructions are good. Make a map.",
							"To speak a single word, use say word. To ask a person or an object, use name, then a comma and the request, such as mouse, go west.",
							"Things in your rucksack must be held before use: get them out first.",
							"If the dumbwaiter is not where you want it, turn the nearest wheel. If the wheel will not turn, turn off wheel first.",
							"Swearing makes a cake of carbolic soap appear. Wash your mouth out with it to carry on.",
							"Look up every name you meet in the History of the Meldrews, and the Greek names in the dictionary. The clues are in there.",
						],
					},
					{
						q: "How do I start: the torch, the rucksack, a way to carry things?",
						hints: [
							"The torch's battery is weak. Wear the gardening gloves and search the insulation rolls in the east annexe for a new one.",
							"Open the torch, empty it, put the new battery in and close it.",
							"To get the gloves from the potting room you must wait: put the old radio from the airing cupboard in Aunt Jemima's room and turn it on, then wait until it fades in.",
							"Ebeneezer's rucksack is in the room south of the east annexe. It holds almost everything.",
						],
					},
				],
			},
			{
				title: "Around the house",
				questions: [
					{
						q: "How do I get the attic key?",
						hints: [
							"It fell between the floorboards in the old winery. A mouse can fetch it.",
							"Take the robot mouse from the basement. Drop it in the room south of the dumbwaiter and talk to it: mouse, go east. Once it is out of earshot, talk to the hole instead: hole, go west.",
							"Send it west twice more, then north, west and north. Send it back the way it came and the key comes out.",
						],
					},
					{
						q: "What can the demon and the angel do for me?",
						hints: [
							"The demon is in the basement, west and south of the dumbwaiter. Ask demon about something, or show it an object. It lies, so reverse what it says.",
							"Later, use the Rod of Stalking on the runner bean south of the garage clearing, climb the beanstalk, and an angel there gives true hints.",
						],
					},
					{
						q: "How do I get through the locked door in the attic stairs?",
						hints: [
							"Put on the gas mask, then unlock and open the door. You only get the points for it much later, so there is nothing else to do there now.",
						],
					},
					{
						q: "The dream, the mascot and the magic word",
						hints: [
							"Lie on the bed and sleep. In the dream, go east and north and read the mascot's description to learn the word lagach. Drop the mascot (it is cursed) and head south, west, southwest and east to escape the dream.",
							"lagach, typed after a picture's name, such as painting, lagach, moves you between works of art you have already seen.",
						],
					},
					{
						q: "How do I get the yellow daisy chain?",
						hints: [
							"Offer the box of chocolates from the cupboard to Aunt Jemima. When she asks which colour, say yellow. The Merlyn's Hat daisy on the calendar is yellow.",
							"Collect the chain from her later, and never drop it.",
						],
					},
					{
						q: "The key on the roof",
						hints: [
							"Go to the cabinet room, turn the crank to open the window, go up and northwest. The key is guarded by Joshua.",
							"Give him the chicken bone.",
						],
					},
					{
						q: "The priest's hole",
						hints: [
							"Put the torch and the brass key into the fireplace in the cabinet room, drop everything else, then go west and down.",
							"Take what you find, then open the hatch with the brass key and drop down to the cellar.",
						],
					},
					{
						q: "How do I find Alison's writing room?",
						hints: [
							"Her pen name is Marie Swelldon, the author of the romance novel. Take MELDREW out of the letters of her name and unscramble what is left.",
							"Look up Alison Meldrew in the History, then push the south wall of the dead end where you found the rucksack.",
						],
					},
				],
			},
			{
				title: "Time travel: Paris and the first rods",
				questions: [
					{
						q: "How do I travel in time at all?",
						hints: [
							"In the observatory, read the poetry book from the library storage room after tightening the loose joint with the wrench. This takes you to Paris.",
							"Later you travel by putting a card or object into the slide projector's slot and walking south through the wall.",
						],
					},
					{
						q: "What do I do in Paris?",
						hints: [
							"North and up to Madame Sosostris's reading room. Push the bell, take the Tarot cards after she throws you out, and look at the mural downstairs.",
							"Outside, go west, take the silk handkerchief, wave it and board the boat. When he lets you, say time.",
						],
					},
					{
						q: "The garden maze",
						hints: [
							"Drop the medicine bottle by the stream, get the garden roller and turn it on. Drive east to flatten a garden statue, then drive north into the maze.",
							"Maze route: north, west, west, north, north, north, north, west, west, west. Get the miniature and the tablet, then drive back and turn the roller off.",
						],
					},
					{
						q: "The ship in the bottle",
						hints: [
							"Put the Ace of Cups in the projector and go south. Search the crates for the model ship, pull its anchor, put what is left in the bottle, and look at it.",
							"Climb the mast, take the flag, go port, then fore for the green branch. Go aft twice, turn the wheel and go down the anchor chain.",
						],
					},
				],
			},
			{
				title: "The rods and the coffin",
				questions: [
					{
						q: "What are the rods?",
						hints: [
							"There are ten, disguised as ordinary things. Wave an object while wearing the yellow daisy chain to reveal a rod. The sooty stick and the old timber spar are the first two.",
							"Alison's dream shows how to tell they are real: pinch yourself while dreaming. Her mirror does not show the sooty stick.",
						],
					},
					{
						q: "How do I find out which rod is which?",
						hints: [
							"Put them in the coffin in the octagon room (reached through the coal bunker and the sandstone passage), close it and open it again. Each rod is named, one at a time.",
							"You need the dog-eared letter, found behind the frame of the charcoal sketch, to read the inscription.",
						],
					},
					{
						q: "How do I use a rod?",
						hints: [
							"Strike it, then point it at what you want to affect. The Rod of Returning and a few others work on yourself: point it at me.",
						],
					},
					{
						q: "The gold key and the clover",
						hints: [
							"Break the windows in Alison's room, look under the sill for the gold key, then close the attic door to reveal a box. Unlock it with the gold key for a four-leaf clover, and wave it.",
						],
					},
				],
			},
			{
				title: "Hamburg, the hedge maze and the bean pole",
				questions: [
					{
						q: "How do I get past the museum's security in Hamburg?",
						hints: [
							"Use the 1420 entry on the map of Hamburg to arrive at the Museum of Arcana. Turn the revolving door once, go northeast, then push the beach ball southwest and south.",
							"Take the tarot box, break the cabinet and take everything, then wait to be captured.",
						],
					},
					{
						q: "I am in the druids' jail. How do I get out?",
						hints: [
							"Before going in, hold the medicine tablet and the Rod of Returning.",
							"Eat the tablet to cancel the drug, take the shepherd's crook, strike the Rod of Returning and point it at yourself.",
						],
					},
					{
						q: "How do I get the bean pole?",
						hints: [
							"Put the miniature in the projector and go south. Head east, then south, until you reach the whitewashed area.",
							"Go west and squeeze the weed killer bottle (from the garage). Then go northwest, take the bean pole, strike the Rod of Returning and leave quickly.",
						],
					},
					{
						q: "How do I get the oak quarterstaff and the marble rose?",
						hints: [
							"Back in Paris, stack the deck: the Eight of Wands first, then the Maiden, then the Star. Push the bell. Madame Sosostris gives you the quarterstaff.",
							"The marble rose is in the garden maze: drive the roller north twice and east three times.",
						],
					},
					{
						q: "How do I open the bronze door in the octagon room?",
						hints: [
							"Wave the new rods and name them in the coffin. Strike the Rod of Bronze and point it at the bronze mural to open a passage down.",
							"Inside: take the key, read the gravestone, smell twice to find the passage to the universe maintenance room, and turn off the electrician's switch.",
							"In the contraption room, use the Rod of Bronze on the bronze wall, go north, and set the panel to spell HENRI BLACK POST.",
						],
					},
				],
			},
			{
				title: "Ancient Greece",
				questions: [
					{
						q: "How do I get past the wall of thorns and Zeus?",
						hints: [
							"Put the Maiden in the projector. Go up the cliff, east and south. Use the Rod of Fire on the thorns.",
							"Use the Rod of Luck on yourself before you go south into Zeus's temple.",
						],
					},
					{
						q: "Homer's three questions",
						hints: [
							"Wake Homer to get his pan-pipes. The answers are Agamemnon, Ptolemy and yellow.",
						],
					},
					{
						q: "The statues in the temple",
						hints: [
							"The statue of Poseidon belongs by the sea in the north east corner, Dionysus with the barrels in the south west, and Demeter in the wheat in the northwest.",
							"Move each one by pushing it. The pushes are: Poseidon northeast, Dionysus southeast then southwest, Demeter southwest then northwest, Poseidon into the northeast corner.",
							"Put the Rosetta stone into the opening before you drop down, then take the amber gem.",
						],
					},
					{
						q: "The goats, the fig and the hairband",
						hints: [
							"Use the Rod of Husbandry on the goats. Take a fig, buy it with the copper coin at the tavern, and give it to Andromeda for her hairband.",
						],
					},
					{
						q: "The priestess of Apollo",
						hints: [
							"Play the pan-pipes, put an edible offering (the fig, or the chocolate biscuit) in the urn and ask her to tell you about anything.",
							"First answer: six arches and a number of paces, which locate the buried strongbox. Write the numbers down. Second answer: a veil of the neck, which is the scarf. Third: the medicine tablet is the antidote.",
						],
					},
				],
			},
			{
				title: "The castle party and the frieze",
				questions: [
					{
						q: "How do I defuse the bomb under the table?",
						hints: [
							"Put the Castle card in the projector and go south. Look at your scarf for the order of colours.",
							"Pull the blue wire, then green, then black, then red, and wait. Take the timer, then go home with the Rod of Returning.",
						],
					},
					{
						q: "What do I do with the timer?",
						hints: [
							"Put the Star card in the projector and go to Greece. Look at the frieze below, then come back up.",
							"Open the photographer's flash, put the red battery in, set the timer and put it in too, close the flash, and put it into the device. Wait for the fireworks.",
						],
					},
				],
			},
			{
				title: "Alexandria",
				questions: [
					{
						q: "How do I get to Alexandria?",
						hints: [
							"Put the charcoal sketch in the slide projector, and notice where the light falls: on Leo. Austin the cat should be there.",
							"Push Austin into the projector room and jump, following him through. He now follows you.",
						],
					},
					{
						q: "The grating, the necropolis and the cloak",
						hints: [
							"Drop the smooth round stone into the grating in the north. In the necropolis, look at the writings, then blow the bird whistle and take the cloak of many colours from the tombstone it indicates. Wear it to enter the parade.",
						],
					},
					{
						q: "The royal museum",
						hints: [
							"Anoint yourself with oil in the room to the south. Take the spindle from the globe. Wait for the messenger to drop two tubes.",
							"Swap the scrolls: short poem in the Alpha tube, epic in the Kappa. Give Kappa to Callimachus, then Alpha to Apollonius, and take the spoils.",
						],
					},
					{
						q: "The grating key and the skiff",
						hints: [
							"The smooth stone and the rusty key are at the west end. Dice with the sailor teaches you the numbers: thu, zal, si, ca, mach, huth.",
							"Unlock the grating, go down, enter the skiff, take the adamantine heart and set sail.",
						],
					},
					{
						q: "The croquet lawn and the astrolabe",
						hints: [
							"Take the spade, the wooden ball and the nuts, and the mallet in the east. Priestess clue numbers go on the croquet lawn: walk X paces direction, in four possible places. The treasure is usually east and north.",
							"Dig up the strongbox, unlock it with the gothic iron key and take the astrolabe.",
						],
					},
					{
						q: "The sarcophagus and Sosostris's tower",
						hints: [
							"Put the amber gem into the tombstone's socket, go down, sleep four times and let the guards finish. Then die until you return to the present, and tweak the sphinx's nose.",
							"Set the sceptre in the three sockets to si, huth, thu. Get into the coffin and close the lid twice.",
							"Turn the cloak inside out for a grey one to enter the priest's tower, then give the green oak quarterstaff to Sosostris for the keepsake.",
						],
					},
					{
						q: "The palace maze",
						hints: [
							"Take off the cloak of many colours before going north, or the guards will kill you. Then wear the purple sash.",
							"The papyrus fragment reads backwards. Treat the smooth stone as a compass: northeast, east, south, then type anoppe.",
							"On the balustrade, put the astrolabe on the mounting and look through the eyepiece.",
						],
					},
				],
			},
			{
				title: "The church and the endgame",
				questions: [
					{
						q: "How do I deal with the adamantine knight?",
						hints: [
							"Take the hand from the spire, drop down twice, and fit the hand, the head and then the heart to the knight in the parish, screwing each on.",
							"Use the Rod of Fire on him, then point east and follow him twice. Give him the marble rose and show him the keepsake.",
							"Point west and follow, then say knight, open stone, then open stone yourself. Point down.",
						],
					},
					{
						q: "Which High Rod do I take?",
						hints: [
							"It does not matter. Cool the one you want with the Rod of Ice before you take it.",
						],
					},
					{
						q: "How do I clean the golden orb?",
						hints: [
							"You are in a chess game. Use the Rod of Sacrifice on white. Then take it to the cellar, where the long wrought iron key opens the last door.",
						],
					},
					{
						q: "Where do the rods go?",
						hints: [
							"Put nine in the sockets: Bronze, Fire, Ice, Husbandry, Luck, Returning, Sacrifice, Stalking and your High Rod.",
							"Keep the Rod of Infinity. Put the orb in the spherical opening, strike the Rod of Infinity and point it at the lemniscus.",
						],
					},
					{
						q: "The final puzzle",
						hints: [
							"Carry nothing but the torch. Get the daisy by swinging on the rope, and wear it. Get the horn and the sandals and wear them. Put the torch in the well.",
							"Hide under the hypocaust, blow the horn and then wave it. Use the Rod of Language on yourself to understand the druids.",
							"When captured, wait for the spy, collapse the tent by taking the pole, run over the coals, take the blue stone and wave the pole.",
							"Back home, read the poetry book, go east and down, wave the blue stone, then give the fifty-franc note to the map man and say carte.",
						],
					},
				],
			},
		],
	},

	jigsaw: {
		title: "Jigsaw",
		credit:
			"Based on the community's step-by-step solution, rewritten here in new words. " +
			"Hints are grouped by chapter in a good order to play them, and each ends in the answer.",
		sections: [
			{
				title: "How the game works",
				questions: [
					{
						q: "How do the chapters work?",
						hints: [
							"You collect sixteen puzzle pieces. Each fits one space on the board in the monument, and placing it unlocks one chapter of history.",
							"Turn a piece until its picture lights up at the space you put it in. If it does not light, pick it up with get and the space name, turn it, and try again.",
							"Set the clock (for example set clock to 59) and press a space on the board to travel. Setting the clock to 1 gets you home sooner.",
							"Each chapter has a crisis you must put right, and often a time window to come home through. Turn the Kaldecki device in a chapter to see how many pieces are left to find there.",
						],
					},
					{
						q: "Why am I drawing animals?",
						hints: [
							"There are sixteen animals to sketch, with a pencil and Emily's book. You need at least four sketches by the end, or you lose the last scene.",
							"Sketch an animal whenever the game points one out. Keep trying if one does not hold still.",
						],
					},
				],
			},
			{
				title: "The start: Century Park and the monument",
				questions: [
					{
						q: "What do I collect in the park first?",
						hints: [
							"Go east to the beer tent, get the sparkler from the potato, and come back west for the first puzzle piece.",
							"Southeast, behind the tent: take the rucksack, search the crate, and take the curious device and the tagged key.",
							"In the church vestry (northeast, then east twice), look under the stool for the pencil and in it for Emily's book.",
						],
					},
					{
						q: "How do I get into the monument?",
						hints: [
							"Go west to Kaldecki's Monument and climb it. The lightning-conductor is made of fuse: light it, wait for the boom, then go down and enter the monument.",
							"Go east to the dusty room. Look under the table for a piece, then clean the table to find the puzzle board.",
							"Turn the corner piece until it fits at A4. Put the centre piece at C2. Set the clock to 59 and press C2.",
						],
					},
				],
			},
			{
				title: "Sarajevo, 1914",
				questions: [
					{
						q: "What happens in the flat over the street?",
						hints: [
							"The tagged key opens the dresser: take the piece inside. Shake hands with Black and let Black talk (answer no if asked if you understand).",
							"Wait for the sniper's rifle, switch the safety off with switch rifle off, and shoot the duke when he appears.",
							"Sketch the horses. When the time window opens, watch what Black does with the device so you can copy it. Then set the clock to 1 to leave.",
						],
					},
				],
			},
			{
				title: "The Titanic",
				questions: [
					{
						q: "Where is the elegant key?",
						hints: [
							"From the reading room go southwest, north, west, south and up to the boat deck. Move the chairs to reach Black's chair and take the book. An elegant key falls out. Read the book for the new distress code: CQD.",
						],
					},
					{
						q: "How do I get the Kaldecki device?",
						hints: [
							"Take the jacket from the gym (up from the first class entrance, then west). In the cabins, unlock Black's door with the elegant key.",
							"Look under the wardrobe for the Kaldecki device and take the long barrelled key from the table. Open the porthole for a puzzle piece.",
						],
					},
					{
						q: "How do I solve the crisis?",
						hints: [
							"Wear the jacket and go to the smoking room. Wait for Benjamin Guggenheim to hand you a letter, then take it to Miss Shutes in the palm court. Take the piece she leaves.",
							"Unlock the wireless room with the long key. Key in CQD on the morse key: C is dah dit dah dit, Q is dah dah dit dah, D is dah dit dit, with no pauses.",
							"To leave through a time window, be at the place on the towel before 2:10 and press the device's button as soon as the air shimmers.",
						],
					},
				],
			},
			{
				title: "The first pieces and the Land",
				questions: [
					{
						q: "Where do the Titanic pieces go?",
						hints: [
							"The corner piece goes at A1 (mould in a dish) and the edge at B1 (a patient in bed). Press A1 next for Clarence Wing.",
						],
					},
					{
						q: "What is the Land?",
						hints: [
							"It is the world you arrive in between chapters. Each piece you place makes one more section of it appear. The pyramid is east of the pagoda: enter it from its northeast door.",
						],
					},
				],
			},
			{
				title: "Clarence Wing",
				questions: [
					{
						q: "How do I help Fleming?",
						hints: [
							"Open the lower door and go down to the asthma lab. Sketch the white mice. Go north to the office and get the jar.",
							"Back up, open the upper door and enter the laboratory. Take the petri dish from under the bench and the certificate, which drops a piece.",
							"When Fleming leaves his heavy suitcase, put the dish on it and push it east. Wait until he finds it. The piece you got goes at C3.",
						],
					},
				],
			},
			{
				title: "Paris",
				questions: [
					{
						q: "How do I get the coin and the tea tray?",
						hints: [
							"Go north twice into the streets and follow the direction the passers-by take until you find the absinthe. Drink it and dance with Black.",
							"Go south twice for the coin, then go back north, open the door and give the coin to the bellboy. Ride the lift to the top floor for a piece, then to the fifth floor.",
							"In the apartment, take the tea tray (it is a piece: pick it up again if you drop it) and the madeleine.",
						],
					},
					{
						q: "How do I solve the crisis?",
						hints: [
							"Go south and west to the tea house. Dip the madeleine in the jasmine tea and eat it. In the dream, swing the pendulum.",
							"Take the paperole that has fallen on the floor and drop it in the fifth floor apartment.",
							"The two new pieces go at B4 and B2.",
						],
					},
				],
			},
			{
				title: "Lenin's train",
				questions: [
					{
						q: "How do I get the permit and the tray?",
						hints: [
							"Wear the uniform from the trunk. Unlock the west compartment with the little key, but do not free the man tied up: search him for a permit.",
							"Ask the soldiers to give you pashka, give it to the boy in the north-east compartment for a paper, and give the paper to Lenin to sign.",
							"In the smoking room queue, look under the bunk, open the vent, take the tray (a piece) and put it in the vent. Leave before you are thrown out.",
						],
					},
					{
						q: "How do I save Lenin?",
						hints: [
							"At the back end of the train take the bomb and throw it. Take the piece there too. The new piece goes at A2.",
						],
					},
				],
			},
			{
				title: "Abbey Road",
				questions: [
					{
						q: "What do I do here?",
						hints: [
							"Wait until Black starts humming, then kiss Black. There is nothing else to collect.",
						],
					},
				],
			},
			{
				title: "Kitty Hawk",
				questions: [
					{
						q: "How do I get the aileron piece?",
						hints: [
							"The flyer keeps landing early because of gusts. Take the anemometer and the bread, then the mandolin from the machine shop. Play it several times until you can play Vivaldi.",
							"Wait for Orville to land and play the mandolin for him twice in a row. He stays, and the next flight succeeds. Take the loose square from the aileron.",
							"Sketch the terrier in the crowd by the railing, and the mouse in the kitchen when it pauses by the mousetrap.",
						],
					},
					{
						q: "How do I get the heater lid?",
						hints: [
							"Take the mosquito powder from the loft bedroom (you can only see it after taking the cap). Shake it, then put bread in the holes in the heater.",
							"The heater explodes and you can take the lid. It is a piece.",
							"The pieces go at B3 and D3.",
						],
					},
				],
			},
			{
				title: "The Snowlands",
				questions: [
					{
						q: "How do I get both pieces here?",
						hints: [
							"Sketch the snow goose, then go east to sketch the snow leopard. In the copse's shed take the grain and the broom.",
							"Go up to the crag for the coil of cable and down to the snowy basin. Sweep the snow, tie the cable to the ring on the disc, and go down.",
							"In the missile, press the green button for a piece and the blue button to solve the crisis. Leave at once, untie the cable and climb out.",
							"Drop the grain on the ground for the goose, go west to the copse, throw the cable at the nest and pull it twice for the second piece.",
						],
					},
				],
			},
			{
				title: "The ghost plane",
				questions: [
					{
						q: "How do I stop the plane crashing?",
						hints: [
							"Time is short. In the cockpit, press CUTENG/L to put out the engine fire, sit in the navigator's chair, switch on the radio, get up and press AUT/P.",
							"Go south twice to the fuselage ring, then west into the west bomb bay and press RES/F for reserve fuel.",
							"Put everything into your sack and drop it, take the safe from the locker, and carry it to the east bomb bay.",
						],
					},
					{
						q: "How do I land and leave?",
						hints: [
							"Turn the alarm off on the clock. Push the control column forward to about 760 feet and wait. When fuel is around 20% and forest rushes by, press LOWER/U, then type land.",
							"Press REL/B straight away and exit (twice). Go east and search the parachute for a gadget. Go west and put it on the safe to open it: take the folder and the shelf, which is a piece.",
							"Black is in the cell. When the wind blows the door open, collect your sack, then press the button on the curious device and put Black in the ball.",
							"Take off the army uniform and drop it before you are captured.",
						],
					},
					{
						q: "The display case in the monument",
						hints: [
							"Put the gadget on the case, open it and take the model. It goes at D1. The ghost plane's piece goes at D2.",
						],
					},
				],
			},
			{
				title: "The Enigma machine",
				questions: [
					{
						q: "What must I learn in the barn?",
						hints: [
							"You are a ghost. Go in and examine the paper on the floor, and write down both numbers at the top (they change every game) and the letter pairs. Note that two wheels sit on top of the wardrobe.",
						],
					},
					{
						q: "How do I set up the machine?",
						hints: [
							"In the duck blind take the cartridge and sketch the mallard through the window. Wear the cap. Go west and north and let yourself be caught: say you are a poacher or a codebreaker.",
							"In the hut open the crate, take the machine out and put in wheels II, IV and V. Set wheel II to the first number from the paper and wheel IV to the second.",
							"Type unstecker to remove every wire. Then connect the pairs: a to g, w to c, v to t, u to j, y to r, d to f and p to x, using stecker.",
							"Pull the lever and type intercept. If nothing happens, press the red button, turn wheel V and try again. Wheel V has ten positions, so at most ten tries.",
						],
					},
				],
			},
			{
				title: "The moon",
				questions: [
					{
						q: "How do I put the lander in the right place?",
						hints: [
							"Take the atlas. When Black mentions Littrow, look up littrow in atlas and show the atlas to Black. Then turn off the alarm.",
						],
					},
					{
						q: "What do I collect outside?",
						hints: [
							"Go down, use the lunar rover, and go south for the gnomon. North three times to the crater for the green clod, north again to the Apollo 17, and north to the sunshade.",
							"East at the rock, climb the boulder, open the pod with the gnomon and take Waldo and the paper.",
							"At the reactor the fuel rod has a crack: wrap it with the sunshade.",
						],
					},
					{
						q: "How do I get the astronauts' fender?",
						hints: [
							"Inside the lander, program Waldo with eight commands: FORWARD 2, RTURN 2, FORWARD 2, RTURN 2, SAMPLE 1, FORWARD 2, RTURN 2, FORWARD 2.",
							"Go to Tortilla Flat, throw the green clod to distract the astronauts, drop Waldo, turn it to face south and press the pink button. It brings back the fender, a piece.",
						],
					},
					{
						q: "How do I save the astronauts?",
						hints: [
							"Plug the cable into Waldo, put Waldo down and make sure your hands are empty. Press its button, take the rod, and put it in the reactor when the door opens.",
							"Pick Waldo up when it comes back and leave it in the rover. Go up into the module and leave with the clock or the window. The piece goes at A3.",
						],
					},
				],
			},
			{
				title: "Berlin",
				questions: [
					{
						q: "How do I draw the hares?",
						hints: [
							"Climb the fence, go southwest, sketch the hare, then go southeast and climb back.",
						],
					},
					{
						q: "How do I stop the Wall coming down too late?",
						hints: [
							"Take the rope from the river, and the Ost-mark note and key from the purse in the apartment upstairs. Search the masonry in the apartment floor for a trap door.",
							"Unlock the Skoda with the cyrillic key, get in, start it, and drive north. Give the note to the window cleaner and take what he throws in.",
							"Return to the apartment, leave the engine running, go down the trap door and into the crevice southwest (not west). Tie the rope to the telephone cables, go up through the manhole and tie it to the Skoda.",
							"Get back in the Skoda and drive.",
						],
					},
				],
			},
			{
				title: "The suffragettes",
				questions: [
					{
						q: "How do I stop Black?",
						hints: [
							"Take the newspaper. Put the madeleine or cornbread in the fountain so the nightingale comes down, and sketch it.",
							"Go southwest to the policeman and throw the newspaper at the handcuffs, take them, return northeast twice and cuff Black to the fence.",
						],
					},
				],
			},
			{
				title: "Egypt",
				questions: [
					{
						q: "How do I get out of the hotel room?",
						hints: [
							"The north door is jammed: break it. In the bathroom take the soap. Open the shutters, catch the mosquito with the soap and sketch it.",
							"A hook and rope arrive at the window: climb down to the barge.",
						],
					},
					{
						q: "What about Black on the barge?",
						hints: [
							"Examine the cans and Black, and wait until Black offers the signed paper. Examine the deck to destroy it.",
							"Open the strongbox with the gadget, and hug or kiss Black. In the morning use the device to let Black go, and take the window yourself.",
						],
					},
				],
			},
			{
				title: "The endgame",
				questions: [
					{
						q: "What do I need before the final scene?",
						hints: [
							"Press D1 and go north through the gates. Ask the gatekeeper about the amulet, then ask him for it.",
							"In the Land, sketch the pterodactyl, then take the rod from the east, sketch the apes to the north, and take the cage from the pagoda.",
						],
					},
					{
						q: "How do I get the grenade across the river?",
						hints: [
							"At the southeast corner of the pyramid wave the rod to make a bridge. Cross it, go east and take the grenade (avoid the toll booth).",
							"The pterodactyl grabs it. Go north to the scree and wait for a rock to fall, then go south, north, take the rock and leave. Drop and take the rock to the west so the pterodactyl takes it and puts the grenade in the woodpecker's nest.",
							"Shake the tree so it falls over the river and sketch the woodpecker.",
						],
					},
					{
						q: "The rabbit and the apes",
						hints: [
							"Drop the rod west of the tree and walk east twice. The rabbit goes south across the tree. Fetch your rod and sketch the rabbit by the apes.",
							"The apes hold the grenade. Throw the rod at the rabbit: the grenade bounces east. Follow it to the two-foot spider and sketch it.",
						],
					},
					{
						q: "How do I get the grenade off the web and clean?",
						hints: [
							"Bring the woodpecker to the web in the cage (the rod attracts it) and open the cage. The spider misses the woodpecker and shakes the grenade loose.",
							"The grenade sticks to your hand: wash it in the river to remove the glue.",
							"Rub the amulet at each corner of the Land until one gives you a gem.",
						],
					},
					{
						q: "How do I destroy the pyramid?",
						hints: [
							"Go to the northwest of the pyramid, pull the pin and throw the grenade in the river.",
						],
					},
					{
						q: "And the very last scene?",
						hints: [
							"Back in the park on New Year's Day 1900, give Emily's book to the Reverend Toby at the table to the northwest, for the teddy bear. You need at least four animals sketched.",
							"Go to the exhibition (southeast, then east), then back west, and give Black the teddy bear.",
						],
					},
				],
			},
		],
	},
};
