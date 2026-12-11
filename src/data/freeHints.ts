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
};
